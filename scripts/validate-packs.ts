// ============================================================
// Pack QA gates (W3) — the publish gate enforced on the bank,
// in AI Studio and by this script:
//   1. zod packWithRefs (referential integrity: evidence ids exist,
//      exactly 3 hints, exactly 1 correct option, traps tagged).
//   2. Answer-position balance in the DETERMINISTIC shuffled order:
//      no position letter may hold >50% of a pack's keys.
//   3. Length-cue audit: test-wise strategies (longest / shortest /
//      second-longest / nearest-mean) must find the key ≤35% across
//      the whole bank.
// Exit code 1 on failure. Output is human-readable for research/EVALS.md.
// Run: bun run scripts/validate-packs.ts
// ============================================================

import { packWithRefs, type Pack } from "../src/lib/oqylab/schema";
import { shuffleDeterministic } from "../src/lib/oqylab/engine";
import { PACKS, ALL_RAW_PACKS, EXPECTED_PACK_COUNT } from "../src/data/packs";
import * as fs from "fs";
import * as path from "path";

interface QaReport {
  packId: string;
  ok: boolean;
  errors: string[];
  positions: Record<string, number>;
  lengthHits: { longest: number; shortest: number; second: number; nearest: number };
}

function auditPack(pack: Pack): QaReport {
  const errors: string[] = [];
  const positions: Record<string, number> = {};
  const lengthHits = { longest: 0, shortest: 0, second: 0, nearest: 0 };
  let choiceCount = 0;

  for (const q of pack.questions) {
    if (
      (q.kind === "choice" || q.kind === "check") &&
      q.options &&
      q.correct &&
      q.options.length >= 3
    ) {
      choiceCount++;
      const shuffled = shuffleDeterministic(q.options, `${pack.id}/${q.id}`);
      const idx = shuffled.findIndex((o) => o.id === q.correct);
      const letter = String.fromCharCode(65 + idx);
      positions[letter] = (positions[letter] ?? 0) + 1;

      // length-cue strategies (kk text length)
      const lens = shuffled.map((o) => o.text.kk.length);
      const correctLen = shuffled[idx].text.kk.length;
      const maxLen = Math.max(...lens);
      const minLen = Math.min(...lens);
      const sorted = [...lens].sort((a, b) => b - a);
      const secondLen = sorted[1] ?? sorted[0];
      const meanLen = lens.reduce((s, x) => s + x, 0) / lens.length;
      const nearest = lens.reduce((best, x) =>
        Math.abs(x - meanLen) < Math.abs(best - meanLen) ? x : best
      );
      if (correctLen === maxLen) lengthHits.longest++;
      if (correctLen === minLen) lengthHits.shortest++;
      if (correctLen === secondLen) lengthHits.second++;
      if (correctLen === nearest) lengthHits.nearest++;
    }
  }

  // position balance: no letter > 50% of 3+ option questions in a pack
  for (const [letter, count] of Object.entries(positions)) {
    if (choiceCount >= 4 && count / choiceCount > 0.5) {
      errors.push(
        `POSITION_BALANCE: letter ${letter} holds ${count}/${choiceCount} keys (>50%)`
      );
    }
  }

  return {
    packId: pack.id,
    ok: errors.length === 0,
    errors,
    positions,
    lengthHits,
  };
}

function main() {
  console.log(`\n=== OqyLab bank QA — ${ALL_RAW_PACKS.length} raw / ${PACKS.length} validated packs ===\n`);
  const reports: QaReport[] = [];
  let allOk = true;

  // Gate 0 — the zod referential-integrity gate re-run LOUDLY:
  // a broken pack must FAIL the check, not silently shrink the bank.
  for (let i = 0; i < ALL_RAW_PACKS.length; i++) {
    const res = packWithRefs.safeParse(ALL_RAW_PACKS[i]);
    if (!res.success) {
      const id = (ALL_RAW_PACKS[i] as { id?: string })?.id ?? `raw#${i}`;
      console.log(`✗ SCHEMA ${id}: ${res.error.issues.map((e) => e.message).join(" | ")}`);
      allOk = false;
    }
  }
  if (PACKS.length !== EXPECTED_PACK_COUNT) {
    console.log(
      `✗ BANK SHRUNK: ${PACKS.length}/${EXPECTED_PACK_COUNT} packs passed — a pack was silently dropped`
    );
    allOk = false;
  }

  for (const pack of PACKS) {
    const report = auditPack(pack);
    reports.push(report);
    if (!report.ok) allOk = false;
    console.log(
      `${report.ok ? "✓" : "✗"} ${report.packId} positions=${JSON.stringify(report.positions)} lengthHits=${JSON.stringify(report.lengthHits)}`
    );
    for (const e of report.errors) console.log(`    ${e}`);
  }

  // bank-wide length-cue audit (≤35% per strategy)
  const totalChoice = reports.reduce(
    (s, r) => s + Object.values(r.positions).reduce((a, b) => a + b, 0),
    0
  );
  const agg = reports.reduce(
    (acc, r) => ({
      longest: acc.longest + r.lengthHits.longest,
      shortest: acc.shortest + r.lengthHits.shortest,
      second: acc.second + r.lengthHits.second,
      nearest: acc.nearest + r.lengthHits.nearest,
    }),
    { longest: 0, shortest: 0, second: 0, nearest: 0 }
  );
  console.log(`\n=== Length-cue audit (bank-wide, ${totalChoice} choice questions) ===`);
  let cueOk = true;
  for (const [k, v] of Object.entries(agg)) {
    const pct = totalChoice === 0 ? 0 : Math.round((v / totalChoice) * 100);
    const ok = pct <= 35;
    if (!ok) cueOk = false;
    console.log(`${ok ? "✓" : "✗"} ${k}: ${v}/${totalChoice} = ${pct}% (limit 35%)`);
  }

  // write data/qa.json for the teacher QA card
  const qa = {
    ts: Date.now(),
    packs: reports.map((r) => ({ id: r.packId, ok: r.ok, positions: r.positions })),
    lengthCue: { totalChoice, ...agg },
  };
  fs.mkdirSync(path.join(process.cwd(), "src/data"), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), "src/data/qa.json"), JSON.stringify(qa, null, 2));

  if (!allOk || !cueOk) {
    console.log("\nRESULT: FAIL (see above)");
    process.exit(1);
  }
  console.log("\nRESULT: PASS");
}

main();
