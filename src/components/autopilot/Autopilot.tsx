"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOnboarding } from "@/lib/onboarding";
import { useDemoMode } from "@/lib/demo-mode";
import { Aborted, Pilot, type AppHandle, type CursorHandle, type Script } from "@/lib/autopilot/runner";
import { onboarding } from "@/lib/autopilot/scripts/onboarding";
import { proposals } from "@/lib/autopilot/scripts/proposals";
import { transactions } from "@/lib/autopilot/scripts/transactions";
import { wallets } from "@/lib/autopilot/scripts/wallets";

// ─── Autopilot ────────────────────────────────────────────────────────────────
// Off unless the URL asks for it:
//   ?autopilot=onboarding              plays as soon as the app is ready (recording)
//   ?autopilot=onboarding&autoplay=0   waits for a "play" message (embedded in the case study)
//
// When embedded, it talks to the parent page (same origin only):
//   → parent  { source: "kushari-autopilot", type: "ready" | "step" | "done" | "stopped", … }
//   ← parent  { target: "kushari-autopilot", cmd: "play" | "stop" }
// Any real click or key press inside the app hands control to the visitor.

const SCRIPTS: Record<string, Script> = { onboarding, proposals, transactions, wallets };

declare global {
  interface Window {
    /** Set by the recording script to timestamp each step (see the capture pipeline). */
    __autopilotMark?: (event: string, detail?: string) => void;
  }
}

function post(message: Record<string, unknown>) {
  window.__autopilotMark?.(String(message.type), message.name as string | undefined);
  if (window.parent === window) return;
  window.parent.postMessage({ source: "kushari-autopilot", ...message }, window.location.origin);
}

export function Autopilot() {
  const { start } = useOnboarding();
  const { setDemoMode } = useDemoMode();
  const cursorRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<AppHandle>({ startOnboarding: start, setDemoMode });
  appRef.current = { startOnboarding: start, setDemoMode };
  // The portal only exists after mount, so server and first client render match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    const params = new URLSearchParams(window.location.search);
    const script = SCRIPTS[params.get("autopilot") ?? ""];
    if (!script || !cursorRef.current) return;

    const el = cursorRef.current;
    const pos = { x: -100, y: -100 };
    const render = () => {
      el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    };
    const cursor: CursorHandle = {
      get x() { return pos.x; },
      get y() { return pos.y; },
      set(x, y) { pos.x = x; pos.y = y; render(); },
      show(x, y) { pos.x = x; pos.y = y; render(); el.dataset.visible = "true"; },
      hide() { el.dataset.visible = "false"; },
      press() { el.dataset.pressed = "true"; },
      release() { el.dataset.pressed = "false"; },
    };

    const app: AppHandle = {
      startOnboarding: () => appRef.current.startOnboarding(),
      setDemoMode: (on) => appRef.current.setDemoMode(on),
    };

    script.setup?.(app);
    // Prototype-only controls (demo toggle, "Show onboarding") stay out of the walkthrough.
    document.documentElement.dataset.autopilot = script.id;

    let controller: AbortController | null = null;
    let finished = false;
    const embedded = window.parent !== window;
    const playing = () => !!controller && !controller.signal.aborted && !finished;

    // Embedded, the walkthrough must not take the keyboard from the host page
    // (an autofocus field would). Hand real focus back; the visitor gets it on click.
    const keepFocusOut = (e: FocusEvent) => {
      if (!embedded || !e.isTrusted || !playing()) return;
      (e.target as HTMLElement).blur?.();
      post({ type: "release-focus" });
    };
    window.addEventListener("focusin", keepFocusOut, true);

    // Embedded, the visitor keeps the app afterwards: bring back the demo controls
    // so they can run onboarding themselves. (Recordings keep them hidden.)
    const handBack = () => {
      if (embedded) delete document.documentElement.dataset.autopilot;
    };

    const stop = (reason: string) => {
      if (!controller || controller.signal.aborted) return;
      controller.abort();
      cursor.hide();
      handBack();
      post({ type: "stopped", reason });
    };

    const play = async () => {
      if (controller || finished) return;
      controller = new AbortController();
      const pilot = new Pilot(cursor, app, controller.signal, !embedded);
      try {
        for (let index = 0; index < script.steps.length; index++) {
          const step = script.steps[index];
          post({ type: "step", name: step.name, index, total: script.steps.length });
          await step.run(pilot);
        }
        finished = true;
        handBack();
        post({ type: "done" });
      } catch (err) {
        if (!(err instanceof Aborted)) {
          console.error(err);
          cursor.hide();
          post({ type: "stopped", reason: "error" });
        }
      }
    };

    // A visitor's own click or key press always wins. (Not wheel: scrolling the
    // case study over the embedded app shouldn't stop the walkthrough.)
    const takeOver = (e: Event) => {
      if (e.isTrusted) stop("takeover");
    };
    window.addEventListener("pointerdown", takeOver, true);
    window.addEventListener("keydown", takeOver, true);

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.target !== "kushari-autopilot") return;
      if (e.data.cmd === "play") play();
      if (e.data.cmd === "stop") stop("command");
    };
    window.addEventListener("message", onMessage);

    let cancelled = false;
    // Wait for fonts and two quiet frames so the first visible frame is final.
    document.fonts.ready.then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (cancelled) return;
        post({ type: "ready", steps: script.steps.map((s) => s.name) });
        if (params.get("autoplay") !== "0") play();
      }));
    });

    return () => {
      cancelled = true;
      controller?.abort();
      window.removeEventListener("pointerdown", takeOver, true);
      window.removeEventListener("keydown", takeOver, true);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("focusin", keepFocusOut, true);
    };
  }, [mounted]);

  if (!mounted) return null;

  return createPortal(
    <div
      ref={cursorRef}
      aria-hidden
      data-visible="false"
      data-pressed="false"
      className="autopilot-cursor"
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        zIndex: 2147483000,
        pointerEvents: "none",
        transform: "translate3d(-100px, -100px, 0)",
        willChange: "transform",
      }}
    >
      <style>{`
        .autopilot-cursor > svg {
          display: block;
          opacity: 0;
          transform-origin: 3px 3px;
          transition: opacity 260ms ease-out, transform 140ms cubic-bezier(.2,.8,.2,1);
          filter: drop-shadow(0 1px 2px rgba(0,0,0,.45)) drop-shadow(0 4px 10px rgba(0,0,0,.25));
        }
        .autopilot-cursor[data-visible="true"] > svg { opacity: 1; }
        .autopilot-cursor[data-pressed="true"] > svg { transform: scale(.84); }
        html[data-autopilot] [data-demo-controls] { visibility: hidden; }
      `}</style>
      {/* Arrow tip sits at the element's origin, so the tip is the click point. */}
      <svg width="22" height="26" viewBox="0 0 22 26" style={{ marginLeft: -3, marginTop: -3 }}>
        <path
          d="M3.5 2.6 L3.5 20.6 L8.4 16.1 L11.6 23.3 L14.9 21.8 L11.8 14.8 L18.3 14.6 Z"
          fill="#fff"
          stroke="#0a0a0a"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    document.body,
  );
}
