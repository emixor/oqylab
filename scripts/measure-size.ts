// ============================================================
// Measured size budget (W7): gzipped weight of the built shell
// (.next/static chunks + public precache files). Writes
// src/data/size.json — the landing hero and the pitch deck
// display the MEASURED number, never an estimate.
// Run: bun run size
// NOTE: in dev this measures the dev chunks (Turbopack) — the
// number is a ceiling; production builds measure smaller.
// ============================================================

import { gzipSync } from "zlib";
import * as fs from "fs";
import * as path from "path";

const APP_VERSION = "2.1.0"; // keep in sync with src/lib/oqylab/version.ts

function walk(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

const staticDir = path.join(process.cwd(), ".next/dev/build/chunks");
const publicFiles = ["/manifest.webmanifest", "/icon.svg", "/sw.js", "/version.json"]
  .map((f) => path.join(process.cwd(), "public", f))
  .filter((f) => fs.existsSync(f));

const files = [
  ...walk(staticDir, [".js", ".css"]),
  ...publicFiles,
];

let gzipTotal = 0;
let rawTotal = 0;
for (const f of files) {
  const buf = fs.readFileSync(f);
  rawTotal += buf.length;
  gzipTotal += gzipSync(buf).length;
}

const kb = Math.round(gzipTotal / 1024);
const out = {
  gzipKb: kb,
  rawKb: Math.round(rawTotal / 1024),
  files: files.length,
  measuredAt: new Date().toISOString(),
  note: "measured by scripts/measure-size.ts (gzip; dev-mode Turbopack chunks + precached public files — a ceiling, not a production number)",
};

fs.writeFileSync(path.join(process.cwd(), "src/data/size.json"), JSON.stringify(out, null, 2));

// build stamp (W7): version.json stays verifiable — excluded from
// the SW cache; builtAt is refreshed on every measurement run
try {
  const vp = path.join(process.cwd(), "public/version.json");
  const prev = JSON.parse(fs.readFileSync(vp, "utf8")) as Record<string, unknown>;
  fs.writeFileSync(
    vp,
    JSON.stringify(
      {
        version: APP_VERSION,
        builtAt: new Date().toISOString(),
        gitSha: prev.gitSha ?? null,
        gzipKb: kb,
      },
      null,
      2
    )
  );
} catch {
  /* version stamp is best-effort */
}

console.log(`measured shell weight: ${kb} KB gzip across ${files.length} files (raw ${out.rawKb} KB)`);
