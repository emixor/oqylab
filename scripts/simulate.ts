// ============================================================
// Simulation harness runner (W2/W13): 500 synthetic students ×
// 4 policies through the REAL engine. Writes src/data/sim.json
// (read by the Питч slide 9 + Honesty) and prints a table for
// research/EVALS.md. Deterministic seed — recomputable.
// Run: bun run sim
// ============================================================

import { runSimulation } from "../src/lib/oqylab/sim";
import * as fs from "fs";
import * as path from "path";

const students = Number(process.argv[2] ?? 500);
const questions = Number(process.argv[3] ?? 40);
const seed = Number(process.argv[4] ?? 42);

const results = runSimulation(students, questions, seed);

const out = {
  students,
  questions,
  seed,
  ts: Date.now(),
  note: "MAE = mean |θ̂ − θ_true| after N questions; mastery threshold θ ≥ 4.5. Deterministic seed; recomputable via `bun run sim`.",
  results,
};

const dest = path.join(process.cwd(), "src/data/sim.json");
fs.writeFileSync(dest, JSON.stringify(out, null, 2));

console.log(`\n=== OqyLab simulation — ${students} students × ${questions} questions (seed ${seed}) ===`);
for (const r of results) {
  console.log(
    `${r.policy.padEnd(20)} MAE=${r.mae.toFixed(3)}  mastered=${(r.masteredShare * 100).toFixed(1)}%  bias=${r.bias >= 0 ? "+" : ""}${r.bias.toFixed(3)}`
  );
}
const evidence = results.find((r) => r.policy === "adaptive_evidence");
const answerOnly = results.find((r) => r.policy === "adaptive_answer");
if (evidence && answerOnly) {
  console.log(
    `\nevidence-first vs answer-only: MAE ${evidence.mae} vs ${answerOnly.mae} (${(answerOnly.mae / evidence.mae).toFixed(1)}× better)`
  );
}
console.log(`\nwritten: ${dest}`);
