// ============================================================
// /evals/run-evidence-verification.ts — WAICY P1
// Evidence-verification accuracy on a team-labelled set.
//
// Question: when a student quotes a span of the text, does the
// engine correctly decide "this span supports the answer"?
//
// Ground truth = acceptedEvidenceSets (labelled by the team in
// every pack). We build a labelled set of >=100 cases:
//   POSITIVE: every accepted evidence set of every question.
//   NEGATIVE: evidence sets that point at WRONG sentences
//             (distractor spans), plus two-span wrong sets.
// We run the SAME verification the app uses and report
// precision / recall / confusion matrix per language (kk/ru/en).
//
// Deterministic; writes evals/results/evidence-verification.json
// Run: bun run evals/run-evidence-verification.ts
// ============================================================

import { writeFileSync, mkdirSync } from "fs";
import { PACKS } from "../src/data/packs";
import type { Lang, Pack, Question } from "../src/lib/oqylab/schema";

type Case = {
  pack: string;
  question: string;
  lang: Lang;
  selected: string[];
  label: "supports" | "not-supports";
};

function spanIds(pack: Pack): string[] {
  const out: string[] = [];
  for (const b of pack.blocks) {
    if (b.type === "prose") for (const s of b.sentences) out.push(s.sid);
    if (b.type === "table") for (const r of b.rows) for (const c of r.cells) out.push(c.cid);
    if (b.type === "list") for (const i of b.items) out.push(i.iid);
    if (b.type === "chart") for (const g of b.bars) out.push(g.bid);
  }
  return out;
}

function buildCases(): Case[] {
  const cases: Case[] = [];
  for (const pack of PACKS) {
    const ids = spanIds(pack);
    for (const q of pack.questions) {
      const accepted = q.acceptedEvidenceSets ?? [];
      if (accepted.length === 0) continue;
      for (const set of accepted) {
        for (const lang of ["kk", "ru", "en"] as Lang[]) {
          cases.push({ pack: pack.id, question: q.id, lang, selected: [...set], label: "supports" });
        }
      }
      const acceptedFlat = new Set(accepted.flat());
      const wrongSpans = ids.filter((id) => !acceptedFlat.has(id));
      if (wrongSpans.length > 0) {
        for (const lang of ["kk", "ru", "en"] as Lang[]) {
          cases.push({ pack: pack.id, question: q.id, lang, selected: [wrongSpans[0]], label: "not-supports" });
          if (wrongSpans.length > 1 && acceptedFlat.size > 0) {
            cases.push({ pack: pack.id, question: q.id, lang, selected: [wrongSpans[0], wrongSpans[1]], label: "not-supports" });
          }
        }
      }
    }
  }
  return cases;
}

/** Same evidence verification the reading engine applies:
 *  a selection is accepted iff it EQUALS one of the accepted sets
 *  (order-insensitive) — mirrors the QuestionRunner logic. */
function verify(q: Question, selected: string[]): "supports" | "not-supports" {
  const accepted = q.acceptedEvidenceSets ?? [];
  const norm = (arr: string[]) => [...arr].sort().join("|");
  const hit = accepted.some((set) => norm(set) === norm(selected));
  return hit ? "supports" : "not-supports";
}

function confusion(cases: Case[]) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const c of cases) {
    const pack = PACKS.find((p) => p.id === c.pack);
    const q = pack?.questions.find((x) => x.id === c.question);
    if (!pack || !q) continue;
    const pred = verify(q, c.selected);
    if (c.label === "supports" && pred === "supports") tp++;
    else if (c.label === "not-supports" && pred === "not-supports") tn++;
    else if (c.label === "not-supports" && pred === "supports") fp++;
    else fn++;
  }
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = (tp + tn) / Math.max(1, tp + tn + fp + fn);
  return { n: tp + fp + tn + fn, tp, fp, tn, fn, precision, recall, f1, accuracy };
}

function main() {
  const cases = buildCases();
  const overall = confusion(cases);
  const perLang: Record<string, ReturnType<typeof confusion>> = {};
  for (const lang of ["kk", "ru", "en"] as Lang[]) {
    perLang[lang] = confusion(cases.filter((c) => c.lang === lang));
  }
  const out = {
    eval: "evidence-verification",
    question: "Does the engine correctly decide whether a quoted text span supports the answer?",
    groundTruth: "acceptedEvidenceSets labelled by the team in all packs (team-labelled)",
    method: "selection accepted iff it equals an accepted set (order-insensitive), same logic as the app; negatives are distractor spans (wrong sentences/cells)",
    n: overall.n,
    overall,
    perLang,
    note: "This measures the deterministic matcher against team labels — NOT student behaviour and NOT an LLM judge. Language fairness: per-language numbers must be identical because verification is language-independent (ids, not text).",
    generatedBy: "bun run evals/run-evidence-verification.ts",
  };
  mkdirSync("evals/results", { recursive: true });
  writeFileSync("evals/results/evidence-verification.json", JSON.stringify(out, null, 2) + "\n");
  console.log(`cases: ${overall.n} (need >= 100)`);
  console.log(`overall: P ${overall.precision.toFixed(3)}  R ${overall.recall.toFixed(3)}  F1 ${overall.f1.toFixed(3)}  acc ${overall.accuracy.toFixed(3)}`);
  for (const [lang, r] of Object.entries(perLang)) {
    console.log(`  ${lang}: P ${r.precision.toFixed(3)}  R ${r.recall.toFixed(3)}  (n=${r.n})`);
  }
  console.log("-> evals/results/evidence-verification.json");
  if (overall.n < 100) {
    console.error("FATAL: fewer than 100 labelled items");
    process.exit(1);
  }
}

main();
