import type { Pilot, Script } from "../runner";

// Chapter 04 — Wallets. Starts on Wallets.
// Two ways to operate a treasury (MPC Vaults, Gnosis Safes) and one to watch
// (Tracked). A vault opens on its snapshot: proposed, available, total. Deposit
// and Send sit at the top; below, previews of its proposals, assets and
// transactions. Then its policy: who must sign and how many, the limits, and a
// change to the rule. A tracked wallet is only watched: a total, its
// assets and transactions.

const sel = (id: string) => `[data-capture="${id}"]`;
const card = (id: number) => `${sel("wallet-card")}[data-wallet-id="${id}"]`;
// The tab wrappers are display: contents; aim at the tab itself.
const tab = (id: string) => `${sel(`wallet-tab-${id}`)} > [role="tab"]`;

/** An open dropdown's option, by its exact label. */
async function option(p: Pilot, label: string): Promise<Element> {
  for (let i = 0; i < 120; i++) {
    const el = Array.from(document.querySelectorAll('[role="option"]')).find((o) => o.textContent?.trim() === label);
    if (el) return el;
    await p.wait(50);
  }
  throw new Error(`autopilot: option "${label}" not found`);
}

const VAULT = 1; // Advertising
const TRACKED = 3; // Operations

export const wallets: Script = {
  id: "wallets",

  setup(app) {
    app.setDemoMode(true);
  },

  steps: [
    {
      name: "Two ways to operate",
      async run(p) {
        p.cursor.show(window.innerWidth * 0.55, window.innerHeight * 0.75);
        await p.find(sel("wallets-vaults"));
        await p.wait(900);
        // Vaults: MPC, threshold signing for the team.
        await p.moveToTarget(sel("wallets-vaults"), 0.03, 0.1, 1100);
        await p.wait(500);
        await p.moveToTarget(card(VAULT), 0.45, 0.55, 1300);
        await p.wait(900);
        // Gnosis Safe: an existing multisig, operated here.
        await p.moveToTarget(sel("wallets-safes"), 0.35, 0.62, 1300);
        await p.wait(1000);
      },
    },
    {
      name: "Watch only",
      async run(p) {
        await p.moveToTarget(sel("wallets-tracked"), 0.3, 0.45, 1200);
        await p.wait(500);
        await p.moveToTarget(sel("wallets-tracked"), 0.3, 0.85, 900);
        await p.wait(1000);
      },
    },
    {
      name: "The snapshot",
      async run(p) {
        await p.click(card(VAULT), 0.3, 0.4);
        await p.find(sel("balance-proposed"));
        await p.wait(1000);
        // What's promised, what's free to spend, what's there.
        await p.moveToTarget(sel("balance-proposed"), 0.3, 0.75, 1000);
        await p.wait(800);
        await p.moveToTarget(sel("balance-available"), 0.3, 0.75, 900);
        await p.wait(800);
        await p.moveToTarget(sel("balance-total"), 0.3, 0.75, 900);
        await p.wait(1200);
      },
    },
    {
      name: "Deposit and send",
      async run(p) {
        await p.click(sel("make-deposit"));
        await p.find(sel("deposit-modal"));
        await p.wait(2600);
        await p.click(`${sel("deposit-modal")} [aria-label="Close modal"]`);
        await p.wait(800);
        // Sending starts a proposal (chapter 02).
        await p.moveToTarget(sel("send-tokens"), 0.5, 0.5, 900);
        await p.wait(1200);
      },
    },
    {
      name: "Previews",
      async run(p) {
        await p.moveToTarget(tab("proposals"), 0.5, 0.2, 1000);
        await p.wait(700);
        await p.click('[aria-label="Filter by Ready to execute"]');
        await p.wait(1300);
        await p.click(tab("assets"));
        await p.wait(1500);
        await p.click(tab("transactions"));
        await p.wait(1500);
      },
    },
    {
      name: "The policy",
      async run(p) {
        await p.click(tab("policy"));
        await p.find(sel("policy-approval"));
        await p.wait(1000);
        // The rule: how many of whom must sign.
        await p.moveToTarget(sel("policy-threshold-text"), 0.25, 0.5, 1000);
        await p.wait(1000);
        await p.moveToTarget(sel("policy-approvers"), 0.03, 0.5, 900);
        await p.moveToTarget(sel("policy-approvers"), 0.82, 0.5, 2600);
        await p.wait(700);
        // And the limits around it: per transaction, networks, assets.
        await p.moveToTarget(sel("policy-limit"), 0.08, 0.68, 1100);
        await p.wait(1000);
        await p.moveToTarget(sel("policy-network"), 0.1, 0.5, 900);
        await p.wait(700);
        await p.moveToTarget(sel("policy-asset"), 0.18, 0.72, 900);
        await p.wait(1100);
      },
    },
    {
      name: "Change the rule",
      async run(p) {
        // Raise the threshold: four signatures instead of three.
        await p.click(sel("policy-approval"), 0.6, 0.2);
        await p.find(`${sel("policy-threshold")} > *`);
        await p.wait(1300);
        await p.click(`${sel("policy-threshold")} > *`);
        await p.click(await option(p, "4"));
        await p.wait(800);
        await p.click(sel("policy-update"));
        await p.wait(900);
        await p.moveToTarget(sel("policy-threshold-text"), 0.25, 0.5, 1000);
        await p.wait(1500);
        // And the limit per transaction: $5,000 to $10,000.
        await p.click(sel("policy-limit"), 0.3, 0.3);
        await p.find(sel("policy-limit-input"));
        await p.wait(500);
        await p.clear(sel("policy-limit-input"));
        await p.type(sel("policy-limit-input"), "10000", 140);
        await p.wait(600);
        await p.click(sel("policy-limit-update"));
        await p.wait(1600);
      },
    },
    {
      name: "A tracked wallet",
      async run(p) {
        await p.click(sel("wallet-back"));
        await p.find(card(TRACKED));
        await p.wait(700);
        await p.click(card(TRACKED), 0.25, 0.5);
        await p.find(sel("balance-total"));
        await p.wait(1000);
        // Watched, not operated: a total, its assets and transactions; no
        // proposals, policy or sending.
        await p.moveToTarget(sel("balance-total"), 0.3, 0.75, 1100);
        await p.wait(1400);
        await p.moveToTarget(tab("assets"), 0.5, 0.5, 1000);
        await p.wait(700);
        await p.moveToTarget(tab("transactions"), 0.5, 0.5, 900);
        await p.wait(1200);
        p.cursor.hide();
        await p.wait(800);
      },
    },
  ],
};
