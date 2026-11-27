// ============================================================
// check-sw.ts (W7) — the freshness gate: recomputes the SHA-256
// shell-version hash from the same inputs as bump-sw.ts and
// FAILS (exit 1) when public/sw.js carries a stale version.
// Wire into CI / pre-deploy: bun run sw:check
// ============================================================

import { createHash } from "crypto";
import * as fs from "fs";
import * as path from "path";

const APP_VERSION = "2.1.0";

const INPUTS = [
  "public/manifest.webmanifest",
  "public/icon.svg",
  "public/version.json",
];

const root = process.cwd();
const hash = createHash("sha256");
for (const rel of INPUTS) {
  const full = path.join(root, rel);
  hash.update(rel);
  if (fs.existsSync(full)) hash.update(fs.readFileSync(full));
  else hash.update("<missing>");
}
hash.update(`app:${APP_VERSION}`);
const expected = `oqylab-shell-${hash.digest("hex").slice(0, 12)}`;

const sw = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
const m = sw.match(/const SHELL_VERSION = "(oqylab-shell-[a-z0-9-]+)";/);
if (!m) {
  console.error("check-sw: SHELL_VERSION constant not found");
  process.exit(1);
}
if (m[1] !== expected) {
  console.error(
    `check-sw: STALE — sw.js has ${m[1]}, expected ${expected}. Run: bun run sw:bump`
  );
  process.exit(1);
}
console.log(`check-sw: OK (${expected})`);
