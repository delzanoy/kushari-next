import type { Script } from "../runner";

// Chapter 03 — Transactions. Starts on View all.
// Read the ledger's columns, open a sent payment to see who initiated, approved
// and executed it, reclassify it in finance's words, find it again by those
// words, and export what you found.

const sel = (id: string) => `[data-capture="${id}"]`;
const firstSent = `${sel("tx-row")}[data-tx-type="Sent"]`;
const row = (id: string) => `${sel("tx-row")}[data-tx-id="${id}"]`;

// The payment followed through the run.
let paymentId = "";

export const transactions: Script = {
  id: "transactions",

  setup(app) {
    paymentId = "";
    app.setDemoMode(true);
  },

  steps: [
    {
      name: "The ledger",
      async run(p) {
        p.cursor.show(window.innerWidth * 0.55, window.innerHeight * 0.7);
        await p.wait(800);
        // Along the columns: type, wallet, counterparty, in, out, classification.
        await p.moveToTarget(sel("tx-columns"), 0.03, 0.5, 1200);
        await p.wait(500);
        await p.moveToTarget(sel("tx-columns"), 0.9, 0.5, 3400);
        await p.wait(1000);
      },
    },
    {
      name: "Who and why",
      async run(p) {
        const target = (await p.find(firstSent)) as HTMLElement;
        paymentId = target.dataset.txId ?? "";
        await p.click(row(paymentId), 0.3, 0.3);
        const details = `${row(paymentId)} ${sel("tx-details")}`;
        await p.find(details);
        await p.wait(700);
        // Initiated, approved, executed: the proposal's story, kept with the money.
        await p.moveToTarget(details, 0.05, 0.2, 1000);
        await p.wait(700);
        await p.moveToTarget(details, 0.22, 0.2, 1100);
        await p.wait(700);
        await p.moveToTarget(details, 0.39, 0.2, 1100);
        await p.wait(1400);
      },
    },
    {
      name: "Speak finance",
      async run(p) {
        await p.click(`${row(paymentId)} ${sel("tx-classification")} > div > div`, 0.4, 0.5);
        await p.find(sel("tx-class-search"));
        await p.wait(600);
        await p.type(sel("tx-class-search"), "Secu", 140);
        await p.wait(700);
        await p.click(`${sel("tx-class-option")}[data-option="Security Audit"]`, 0.3, 0.5);
        await p.wait(1600);
      },
    },
    {
      name: "Find it",
      async run(p) {
        await p.click(sel("tx-search"), 0.3, 0.5);
        await p.type(sel("tx-search"), "Security Audit", 90);
        await p.wait(1000);
        // The payment just reclassified, then everything else filed under it.
        await p.moveToTarget(row(paymentId), 0.84, 0.14, 1100);
        await p.wait(900);
        const rows = document.querySelectorAll(sel("tx-row"));
        await p.moveToTarget(rows[rows.length - 1], 0.84, 0.5, 2600);
        await p.wait(1200);
      },
    },
    {
      name: "Hand off",
      async run(p) {
        await p.click(sel("tx-export"));
        // "Exporting CSV", then back. (No file while the walkthrough plays.)
        await p.wait(2400);
        p.cursor.hide();
        await p.wait(800);
      },
    },
  ],
};
