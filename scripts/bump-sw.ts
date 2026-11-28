// ============================================================
// bump-sw.ts (W7) — SW cache-version discipline (jolserik's
// pattern): the shell cache name is the SHA-256 hash of the
// precached public files + the app version, written into
// public/sw.js. Any change to a precached asset changes the hash
// → a new bucket name → old shell caches are dropped on activate.
// Run: bun run sw:bump   (after changing precached files)
// ============================================================

import { createHash } from "crypto";
import * as fs from "fs";
import * as path from "path";

const APP_VERSION = "2.2.0";

// precache inputs: the PUBLIC files the SW precaches plus the
// version stamp (the "/" HTML is server-rendered and covered by
// the APP_VERSION salt — documented honestly).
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
const digest = hash.digest("hex").slice(0, 12);
const shellVersion = `oqylab-shell-${digest}`;

const swPath = path.join(root, "public/sw.js");
let sw = fs.readFileSync(swPath, "utf8");
const re = /const SHELL_VERSION = "oqylab-shell-[a-z0-9-]+";/;
if (!re.test(sw)) {
  console.error("bump-sw: SHELL_VERSION constant not found in public/sw.js");
  process.exit(1);
}
sw = sw.replace(re, `const SHELL_VERSION = "${shellVersion}";`);
fs.writeFileSync(swPath, sw);
console.log(`bump-sw: shell cache version → ${shellVersion}`);
