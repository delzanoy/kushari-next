import type { Script } from "../runner";

// Chapter 01 — Onboarding.
// A new teammate's first minute: identity, workspace, then the three wallet types.
// Demo data is off so the app behind the overlay is the empty state a new user sees.

const sel = (id: string) => `[data-capture="${id}"]`;

export const onboarding: Script = {
  id: "onboarding",

  setup(app) {
    for (const key of ["kb_userName", "kb_userPreset", "kb_userPins", "kb_workspaceName", "kb_isWorkspaceSkipped"]) {
      sessionStorage.removeItem(key);
    }
    app.setDemoMode(false);
  },

  steps: [
    {
      name: "Open",
      async run(p) {
        p.cursor.show(window.innerWidth * 0.62, window.innerHeight * 0.58);
        await p.wait(700);
        p.app.startOnboarding();
        await p.wait(1300);
      },
    },
    {
      name: "Pick a colour",
      async run(p) {
        await p.click(sel("preset-Aurora"));
        await p.wait(650);
      },
    },
    {
      name: "Shape the gradient",
      async run(p) {
        // Pull one colour point across the card, then drop a new one.
        await p.drag(`${sel("forge-pin")}:nth-of-type(1)`, 150, 70, 1200);
        await p.wait(350);
        await p.click(sel("forge-canvas"), 0.78, 0.3);
        await p.wait(500);
      },
    },
    {
      name: "Type your name",
      async run(p) {
        await p.click(sel("forge-name"));
        // Out of the way of the letters, the way a hand drifts off after clicking.
        await p.moveToTarget(sel("forge-card"), 0.74, 0.78, 700);
        await p.type(sel("forge-name"), "Delanoy Kunil");
        await p.wait(450);
      },
    },
    {
      name: "Save identity",
      async run(p) {
        await p.click(sel("forge-save"));
        // Coin flip, "Identity forged", then the app moves on by itself (3.8s).
        await p.find(sel("workspace-input"), 8000);
        await p.wait(700);
      },
    },
    {
      name: "Name the workspace",
      async run(p) {
        await p.click(sel("workspace-input"));
        await p.moveToTarget(sel("workspace-input"), 0.55, 3.6, 600);
        await p.type(sel("workspace-input"), "Acme Co.", 95);
        await p.wait(400);
        await p.click(sel("workspace-save"));
        await p.find(sel("tour-finish"), 6000);
        await p.wait(900);
      },
    },
    {
      name: "Meet the wallets",
      async run(p) {
        await p.moveToTarget(sel("wallet-mpc-vault"), 0.4, 0.35, 900);
        await p.wait(700);
        await p.moveToTarget(sel("wallet-gnosis-safe"), 0.45, 0.4, 1000);
        await p.wait(700);
        await p.moveToTarget(sel("wallet-tracked"), 0.45, 0.4, 1000);
        await p.wait(800);
      },
    },
    {
      name: "Finish",
      async run(p) {
        await p.click(sel("tour-finish"));
        await p.wait(1100);
        // The payoff: your workspace and your avatar are now the app's own.
        await p.moveToTarget(sel("workspace-switcher"), 0.6, 0.5, 1000);
        await p.wait(900);
        await p.moveToTarget(sel("user-footer"), 0.17, 0.78, 900);
        await p.wait(1400);
        p.cursor.hide();
        await p.wait(500);
      },
    },
  ],
};
