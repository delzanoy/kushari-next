// Builds the static demo of Kushari that the portfolio case study embeds.
//
//   node scripts/build-demo.mjs            build from the saved API snapshot
//   node scripts/build-demo.mjs --refresh  fetch a fresh snapshot first
//
// Output: out/ — copy it to the portfolio's public/kushari-app/.
// The demo reads data from out/demo-api/ (a snapshot), so it never waits on the
// live backend and every visit and recording shows the same numbers.

import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { realNamesIn, renameForDemo } from "./demo-names.mjs";

const API = "https://cmcserver-gifu.onrender.com";
const SNAPSHOT = "demo-data/api";
const ENDPOINTS = ["wallets", "cryptocurrencies", "assets", "transactions", "proposals", "addresses", "groups", "members", "workspaces"];

async function get(path) {
  const res = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.text();
}

function save(path, body) {
  const file = join(SNAPSHOT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
}

if (process.argv.includes("--refresh") || !existsSync(join(SNAPSHOT, "wallets"))) {
  console.log("Fetching API snapshot…");
  for (const path of ENDPOINTS) save(path, await get(path));
  for (const { id } of JSON.parse(readFileSync(join(SNAPSHOT, "wallets"), "utf8"))) {
    save(`wallet/${id}`, await get(`wallet/${id}`));
  }
}

// Route handlers can't be exported statically; set them aside for this build only.
const api = "src/app/api";
const aside = ".api-aside";
renameSync(api, aside);
try {
  rmSync("out", { recursive: true, force: true });
  execSync("npx next build", {
    stdio: "inherit",
    env: { ...process.env, STATIC_EXPORT: "1", NEXT_PUBLIC_BASE_URL: "/kushari-app/demo-api" },
  });
} finally {
  renameSync(aside, api);
}

cpSync(SNAPSHOT, "out/demo-api", { recursive: true });

// Fictional people in place of the sample data's real ones: the API snapshot,
// the pre-rendered pages and the app's own fallbacks in the JS bundles.
const TEXT = new Set(["", ".js", ".html", ".txt", ".json", ".rsc"]);
const leftovers = new Set();
function rename(dir) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (statSync(file).isDirectory()) { rename(file); continue; }
    if (!TEXT.has(extname(name))) continue;
    const before = readFileSync(file, "utf8");
    const after = renameForDemo(before);
    if (after !== before) writeFileSync(file, after);
    for (const n of realNamesIn(after)) leftovers.add(n);
  }
}
rename("out");
if (leftovers.size) throw new Error(`Real names left in the demo: ${[...leftovers].join(", ")}`);

console.log("Static demo ready in out/");
