import type { Pilot, Script } from "../runner";

// Chapter 02 — Proposals. Starts on a wallet (/wallets/5, Fundraiser).
// You propose a transfer from Send tokens and it joins the Needs approval queue.
// Then one that waits on you: you read the policy and sign with 2FA, your
// signature meets the threshold, it moves to Ready to execute, and it goes out.
// Last, another is rejected and lands in Discarded.

const sel = (id: string) => `[data-capture="${id}"]`;
// The tab wrappers are display: contents; aim at the tab itself.
const tab = (id: string) => `${sel(`tab-${id}`)} > *`;
const waiting = `${sel("proposal-row")}[data-proposal-status="ACTION_REQUIRED"]`;
const row = (id: string) => `${sel("proposal-row")}[data-proposal-id="${id}"]`;
const combo = (id: string) => `${sel(id)} [role="combobox"]`;

/** An open dropdown's option, by its label. */
async function option(p: Pilot, label: string): Promise<Element> {
  for (let i = 0; i < 120; i++) {
    const el = Array.from(document.querySelectorAll('[role="option"]')).find((o) => o.textContent?.trim().startsWith(label));
    if (el) return el;
    await p.wait(50);
  }
  throw new Error(`autopilot: option "${label}" not found`);
}

// The proposal approved in this run, followed into the next tab.
let approved = "";

export const proposals: Script = {
  id: "proposals",

  setup(app) {
    approved = "";
    app.setDemoMode(true);
  },

  steps: [
    {
      name: "Send tokens",
      async run(p) {
        p.cursor.show(window.innerWidth * 0.5, window.innerHeight * 0.62);
        await p.wait(600);
        await p.click(sel("send-tokens"));
        await p.find(sel("send-modal"));
        await p.wait(700);
      },
    },
    {
      name: "Choose the asset",
      async run(p) {
        await p.click(combo("send-network"));
        await p.click(await option(p, "Ethereum"), 0.3, 0.5);
        await p.wait(300);
        await p.click(combo("send-asset"));
        await p.click(await option(p, "USDC"), 0.3, 0.5);
        await p.wait(350);
        await p.click(sel("send-continue"));
        await p.wait(500);
      },
    },
    {
      name: "Recipient and amount",
      async run(p) {
        await p.click(sel("send-few"), 0.3, 0.4);
        await p.wait(400);
        await p.click(sel("send-address"), 0.4, 0.5);
        await p.paste(sel("send-address"), "0x8f3A2cC1d94e5B7a61E0f2b4D9c3A8e71F5b2C04");
        await p.wait(350);
        await p.click(sel("send-amount"), 0.3, 0.5);
        await p.type(sel("send-amount"), "2500", 120);
        await p.wait(400);
        await p.click(sel("send-review"));
        await p.wait(500);
      },
    },
    {
      name: "Propose the transfer",
      async run(p) {
        await p.click(sel("send-comment"), 0.3, 0.5);
        await p.type(sel("send-comment"), "Audit retainer, Q1.", 70);
        await p.wait(300);
        await p.click(combo("send-classification"));
        await p.click(await option(p, "Vendor Payment"), 0.3, 0.5);
        await p.wait(350);
        await p.click(sel("send-submit"));
        // "Transfer proposed. Approvers will be notified."
        await p.find(sel("send-done"));
        await p.wait(1300);
        await p.click(sel("send-view"));
      },
    },
    {
      name: "In the queue",
      async run(p) {
        // Yours leads Needs approval: you've signed, the others are next.
        await p.find(`${sel("proposal-row")}[data-proposal-status="ACTIONED"]`);
        await p.wait(500);
        await p.moveToTarget(`${sel("proposal-row")}[data-proposal-status="ACTIONED"]`, 0.88, 0.62, 900);
        await p.wait(1300);
      },
    },
    {
      name: "Show my actions",
      async run(p) {
        // Narrow the queue to what waits on you: yours steps aside, it's with the others now.
        await p.click(sel("show-my-actions"));
        await p.wait(1500);
      },
    },
    {
      name: "What needs you",
      async run(p) {
        // The first payment waiting on your signature.
        await p.moveToTarget(waiting, 0.88, 0.62, 900);
        await p.wait(600);
      },
    },
    {
      name: "Read the policy",
      async run(p) {
        const target = await p.find(waiting);
        approved = (target as HTMLElement).dataset.proposalId ?? "";
        await p.click(target, 0.4, 0.62);
        await p.find(sel("review-modal"));
        await p.wait(700);
        // Who has signed, and that yours is the one still needed.
        await p.moveToTarget(sel("review-you"), 0.3, 0.5, 900);
        await p.wait(1100);
      },
    },
    {
      name: "Leave a note",
      async run(p) {
        await p.click(sel("review-comment"), 0.3, 0.5);
        await p.moveToTarget(sel("review-comment"), 0.85, 1.9, 600);
        await p.type(sel("review-comment"), "Matches the invoice.", 80);
        await p.wait(500);
      },
    },
    {
      name: "Approve with 2FA",
      async run(p) {
        await p.click(sel("review-approve"));
        await p.find(sel("review-2fa"));
        await p.wait(500);
        await p.click(sel("review-2fa"), 0.3, 0.5);
        await p.moveToTarget(sel("review-2fa"), 0.5, 2.4, 500);
        await p.type(sel("review-2fa"), "482913", 110);
        await p.wait(400);
        await p.click(sel("review-confirm"));
        // "3 of 3 signed. Ready to execute." Then the review closes by itself.
        await p.find(sel("review-outcome"), 4000);
        await p.wait(1800);
        // Back to the whole list.
        await p.click(sel("show-my-actions"));
        await p.wait(600);
      },
    },
    {
      name: "Ready to execute",
      async run(p) {
        await p.click(tab("ready-to-execute"));
        await p.wait(700);
        // The proposal you just signed leads the tab.
        await p.moveToTarget(row(approved), 0.5, 0.62, 900);
        await p.wait(500);
        await p.click(`${row(approved)} ${sel("proposal-action")}`);
        await p.find(sel("review-execute"));
        await p.wait(900);
      },
    },
    {
      name: "Execute",
      async run(p) {
        await p.click(sel("review-execute"));
        await p.find(sel("review-outcome"), 4000);
        await p.wait(1800);
        // Executing, then it leaves the list: it's a transaction now.
        await p.moveToTarget(tab("ready-to-execute"), 0.5, 2.2, 800);
        await p.wait(2000);
      },
    },
    {
      name: "Reject one",
      async run(p) {
        await p.click(tab("needs-approval"));
        await p.wait(700);
        await p.click(waiting, 0.4, 0.62);
        await p.find(sel("review-modal"));
        await p.wait(800);
        await p.click(sel("review-reject"));
        await p.find(sel("review-2fa"));
        await p.wait(400);
        await p.click(sel("review-2fa"), 0.3, 0.5);
        await p.type(sel("review-2fa"), "482913", 110);
        await p.wait(300);
        await p.click(sel("review-confirm"));
        await p.find(sel("review-outcome"), 4000);
        await p.wait(1800);
      },
    },
    {
      name: "Discarded",
      async run(p) {
        await p.click(tab("discarded"));
        await p.wait(800);
        await p.moveToTarget(`${sel("proposal-row")}[data-proposal-status="DECLINED"]`, 0.88, 0.62, 900);
        await p.wait(1600);
        p.cursor.hide();
        await p.wait(600);
      },
    },
  ],
};
