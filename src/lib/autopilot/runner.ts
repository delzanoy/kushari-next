// ─── Autopilot runner ─────────────────────────────────────────────────────────
// Plays a scripted walkthrough of the real app: a visible cursor moves on eased
// paths and fires the same pointer, mouse and input events a person would.
// Every wait goes through setTimeout / requestAnimationFrame / performance.now,
// so a slowed clock (used when recording video) slows the whole walkthrough
// with it, frame for frame.

export interface CursorHandle {
  show: (x: number, y: number) => void;
  hide: () => void;
  set: (x: number, y: number) => void;
  press: () => void;
  release: () => void;
  readonly x: number;
  readonly y: number;
}

export interface AppHandle {
  startOnboarding: () => void;
  setDemoMode: (on: boolean) => void;
}

export interface Step {
  name: string;
  run: (pilot: Pilot) => Promise<void>;
}

export interface Script {
  id: string;
  /** Runs before the first frame the viewer should see. */
  setup?: (app: AppHandle) => void;
  steps: Step[];
}

export class Aborted extends Error {
  constructor() {
    super("autopilot stopped");
  }
}

type Target = string | Element;
type Point = { x: number; y: number };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Small deterministic jitter so typing has a human rhythm but every take matches.
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class Pilot {
  private hovered: Element | null = null;
  private pressed = false;
  private rand = seeded(7);

  constructor(
    readonly cursor: CursorHandle,
    readonly app: AppHandle,
    private signal: AbortSignal,
    /** Off when embedded: real focus would pull the keyboard out of the host page. */
    private realFocus = true,
  ) {}

  /** Focuses for real, or (embedded) only tells the UI it is focused. */
  private focus(el: HTMLElement) {
    if (this.realFocus) {
      if (document.activeElement !== el) el.focus({ preventScroll: true });
      return;
    }
    el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    el.dispatchEvent(new FocusEvent("focus"));
  }

  private check() {
    if (this.signal.aborted) throw new Aborted();
  }

  wait(ms: number): Promise<void> {
    this.check();
    return new Promise((resolve, reject) => {
      const id = setTimeout(() => {
        this.signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(id);
        reject(new Aborted());
      };
      this.signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  private frame(): Promise<number> {
    this.check();
    return new Promise((resolve) => requestAnimationFrame(resolve));
  }

  /** Resolves with the element once it is in the DOM and has a size. */
  async find(target: Target, timeout = 8000): Promise<Element> {
    // Time counts only while frames run: a page in a background tab gets few or
    // no frames, and that pause mustn't read as the element never appearing.
    let waited = 0;
    let last = performance.now();
    for (;;) {
      const el = typeof target === "string" ? document.querySelector(target) : target;
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return el;
      }
      if (waited > timeout) throw new Error(`autopilot: ${String(target)} not found`);
      const now = await this.frame();
      waited += Math.min(now - last, 100);
      last = now;
    }
  }

  /** A point inside the element: fx, fy are fractions of its box (0.5, 0.5 is the centre). */
  async pointIn(target: Target, fx = 0.5, fy = 0.5): Promise<Point> {
    const el = await this.find(target);
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * fx, y: r.top + r.height * fy };
  }

  // ── Movement ───────────────────────────────────────────────────────────────

  /** Moves along a gentle arc. Duration scales with distance unless given. */
  async moveTo(to: Point, duration?: number, onStep?: (p: Point) => void) {
    const from = { x: this.cursor.x, y: this.cursor.y };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const ms = duration ?? Math.min(1100, 380 + dist * 0.75);
    // Control point pushed off the straight line: a hand never moves on a ruler.
    const bend = Math.min(60, dist * 0.12);
    const cx = from.x + dx / 2 + (-dy / (dist || 1)) * bend;
    const cy = from.y + dy / 2 + (dx / (dist || 1)) * bend;
    const t0 = performance.now();
    for (;;) {
      const now = await this.frame();
      const t = Math.min(1, (now - t0) / ms);
      const e = ease(t);
      const u = 1 - e;
      const p = {
        x: u * u * from.x + 2 * u * e * cx + e * e * to.x,
        y: u * u * from.y + 2 * u * e * cy + e * e * to.y,
      };
      this.cursor.set(p.x, p.y);
      this.fireAt("pointermove", p);
      this.fireAt("mousemove", p);
      onStep?.(p);
      if (t >= 1) break;
    }
    this.hoverAt(to);
  }

  async moveToTarget(target: Target, fx = 0.5, fy = 0.5, duration?: number) {
    await this.moveTo(await this.pointIn(target, fx, fy), duration);
  }

  // ── Events ─────────────────────────────────────────────────────────────────

  private at(p: Point): Element {
    return document.elementFromPoint(p.x, p.y) ?? document.body;
  }

  private init(p: Point, extra: Record<string, unknown> = {}) {
    return {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: p.x,
      clientY: p.y,
      screenX: p.x,
      screenY: p.y,
      button: 0,
      buttons: this.pressed ? 1 : 0,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      ...extra,
    };
  }

  private fire(el: Element, type: string, p: Point, extra?: Record<string, unknown>) {
    const Ctor = type.startsWith("pointer") ? PointerEvent : MouseEvent;
    el.dispatchEvent(new Ctor(type, this.init(p, extra)));
  }

  private fireAt(type: string, p: Point) {
    this.fire(this.at(p), type, p);
  }

  /** Enter / leave events so hover-driven UI responds to the cursor. */
  private hoverAt(p: Point) {
    const next = this.at(p);
    const prev = this.hovered;
    if (next === prev) return;
    const chain = (el: Element | null) => {
      const out: Element[] = [];
      for (let n = el; n; n = n.parentElement) out.push(n);
      return out;
    };
    const prevChain = chain(prev);
    const nextChain = chain(next);
    if (prev) {
      this.fire(prev, "pointerout", p, { relatedTarget: next });
      this.fire(prev, "mouseout", p, { relatedTarget: next });
      for (const n of prevChain) if (!nextChain.includes(n)) {
        this.fire(n, "pointerleave", p, { bubbles: false, relatedTarget: next });
        this.fire(n, "mouseleave", p, { bubbles: false, relatedTarget: next });
      }
    }
    this.fire(next, "pointerover", p, { relatedTarget: prev });
    this.fire(next, "mouseover", p, { relatedTarget: prev });
    for (const n of nextChain.reverse()) if (!prevChain.includes(n)) {
      this.fire(n, "pointerenter", p, { bubbles: false, relatedTarget: prev });
      this.fire(n, "mouseenter", p, { bubbles: false, relatedTarget: prev });
    }
    this.hovered = next;
  }

  /** Moves to the target and clicks it, with a visible press. */
  /** Scrolls the target into view if something (a scroll box, the window) hides it. */
  async reveal(target: Target, fx = 0.5, fy = 0.5) {
    const el = await this.find(target);
    const p = await this.pointIn(el, fx, fy);
    const hit = document.elementFromPoint(p.x, p.y);
    if (hit && (el === hit || el.contains(hit))) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    await this.wait(600);
  }

  async click(target: Target, fx = 0.5, fy = 0.5) {
    await this.reveal(target, fx, fy);
    await this.moveToTarget(target, fx, fy);
    // The target may have moved while the cursor travelled (a modal still
    // expanding, a list settling): re-aim before pressing.
    const now = await this.pointIn(target, fx, fy);
    if (Math.hypot(now.x - this.cursor.x, now.y - this.cursor.y) > 3) await this.moveTo(now, 260);
    await this.wait(90);
    await this.clickHere();
  }

  async clickHere() {
    const p = { x: this.cursor.x, y: this.cursor.y };
    const el = this.at(p);
    this.pressed = true;
    this.cursor.press();
    this.fire(el, "pointerdown", p);
    this.fire(el, "mousedown", p);
    const focusable = el.closest("input, textarea, button, [tabindex]") as HTMLElement | null;
    if (focusable) this.focus(focusable);
    await this.wait(110);
    this.pressed = false;
    this.cursor.release();
    this.fire(el, "pointerup", p);
    this.fire(el, "mouseup", p);
    this.fire(el, "click", p, { detail: 1 });
  }

  /** Presses on the target and drags it by (dx, dy) pixels, without a click at the end. */
  async drag(target: Target, dx: number, dy: number, duration = 1100) {
    await this.moveToTarget(target);
    await this.wait(120);
    const start = { x: this.cursor.x, y: this.cursor.y };
    const el = this.at(start);
    this.pressed = true;
    this.cursor.press();
    this.fire(el, "pointerdown", start);
    this.fire(el, "mousedown", start);
    await this.wait(140);
    await this.moveTo({ x: start.x + dx, y: start.y + dy }, duration);
    await this.wait(120);
    const end = { x: this.cursor.x, y: this.cursor.y };
    this.pressed = false;
    this.cursor.release();
    // Released on the window, as the card listens there; no click follows a drag.
    window.dispatchEvent(new PointerEvent("pointerup", this.init(end)));
    window.dispatchEvent(new MouseEvent("mouseup", this.init(end)));
  }

  /** Pastes into an input: the whole value lands at once, as from the clipboard. */
  async paste(target: Target, text: string) {
    const input = (await this.find(target)) as HTMLInputElement | HTMLTextAreaElement;
    this.focus(input);
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setValue = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
    const mod = { key: "Meta", metaKey: true, bubbles: true, cancelable: true };
    input.dispatchEvent(new KeyboardEvent("keydown", mod));
    input.dispatchEvent(new KeyboardEvent("keydown", { ...mod, key: "v" }));
    setValue.call(input, input.value + text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keyup", { ...mod, key: "v" }));
    input.dispatchEvent(new KeyboardEvent("keyup", mod));
    await this.wait(120);
  }

  /** Types into an input as keystrokes, at a steady but human cadence. */
  /** Select a field's text and delete it, as Cmd+A then Backspace would. */
  async clear(target: Target) {
    const input = (await this.find(target)) as HTMLInputElement | HTMLTextAreaElement;
    this.focus(input);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "a", metaKey: true, bubbles: true }));
    input.setSelectionRange(0, input.value.length);
    await this.wait(260);
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, "");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await this.wait(160);
  }

  async type(target: Target, text: string, perChar = 85) {
    const input = (await this.find(target)) as HTMLInputElement | HTMLTextAreaElement;
    this.focus(input);
    const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setValue = Object.getOwnPropertyDescriptor(proto, "value")!.set!;
    for (const ch of text) {
      const key = { key: ch, bubbles: true, cancelable: true };
      input.dispatchEvent(new KeyboardEvent("keydown", key));
      setValue.call(input, input.value + ch);
      input.setSelectionRange(input.value.length, input.value.length);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keyup", key));
      const pause = ch === " " ? perChar * 1.6 : perChar * (0.7 + this.rand() * 0.6);
      await this.wait(pause);
    }
  }
}
