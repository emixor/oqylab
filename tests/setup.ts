// ============================================================
// Test setup (bun test preload) — a dedicated SQLite test DB +
// deterministic AI mock mode so no test ever depends on the
// network or the LLM (operating rule 1).
// ============================================================

import { spawnSync } from "child_process";
import * as fs from "fs";

process.env.DATABASE_URL = "file:/home/z/my-project/db/test.db";
process.env.OQYLAB_AI_MOCK = "1";

const testDb = "/home/z/my-project/db/test.db";
// treat an empty file as missing (a bare connect creates 0 bytes)
if (!fs.existsSync(testDb) || fs.statSync(testDb).size === 0) {
  if (fs.existsSync(testDb)) fs.rmSync(testDb);
  console.log("[test setup] creating test database…");
  const r = spawnSync(
    "bunx",
    ["prisma", "db", "push", "--skip-generate", "--accept-data-loss"],
    {
      stdio: "pipe",
      cwd: "/home/z/my-project",
      env: { ...process.env }, // explicit env — bun spawnSync needs it
    }
  );
  if (r.status !== 0 || !fs.existsSync(testDb)) {
    console.error("[test setup] prisma db push failed:", String(r.stderr));
    process.exit(1);
  }
  console.log("[test setup] test database ready");
}
