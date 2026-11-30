import { readFileSync } from "node:fs";
import { join } from "node:path";

// Build-time only. The static demo build (scripts/build-demo.mjs) reads the API
// snapshot in demo-data/api; the server build returns nothing and renders on request.
export function demoWalletIds(): { id: string }[] {
  if (!process.env.STATIC_EXPORT) return [];
  const wallets = JSON.parse(readFileSync(join(process.cwd(), "demo-data/api/wallets"), "utf8")) as { id: number }[];
  return wallets.map((w) => ({ id: String(w.id) }));
}
