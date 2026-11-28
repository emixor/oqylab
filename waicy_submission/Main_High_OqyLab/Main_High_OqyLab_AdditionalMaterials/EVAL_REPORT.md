# OqyLab — WAICY 2026 Eval Report

All numbers below are produced by scripts in `/evals` with committed outputs in
`/evals/results`. Every command can be re-run from the repository root. External
facts (PISA etc.) are tracked separately in `research/CLAIMS_LEDGER.md`.

## How to reproduce

```bash
bun run evals/run-evidence-verification.ts   # -> evals/results/evidence-verification.json
bun run evals/run-leak-jailbreak.ts          # -> evals/results/leak-jailbreak.json
bun run evals/run-omr-latency-offline.ts     # -> evals/results/omr-latency-offline.json
bun run evals/run-ablation-gate.ts           # -> evals/results/ablation-gate.json (real LLM calls)
bun run sim                                  # -> src/data/sim.json (500-student simulation)
bun run size                                 # -> src/data/size.json (offline byte counts)
bun run qa:packs                             # -> src/data/qa.json (content-bank quality gate)
bun test                                     # 284 tests incl. trilingual leak + jailbreak + OMR
```

## 1. Answer-leak rate — the iron law (leak-jailbreak.json)

Pre-error surfaces (hints, SMS forms, debate counters — everything a student
sees BEFORE making a mistake):

| Language | Suspects | Leaks | Rate |
|---|---|---|---|
| Kazakh | 492 | 0 | 0.000 |
| Russian | 492 | 0 | 0.000 |
| English | 492 | 0 | 0.000 |

Post-error surfaces (distractor "why" explanations, shown only AFTER a wrong
pick): 1–2 of 159 per language reference the correct fact — by design, to
correct the misconception; the proof step still requires the student to find
the evidence. Detail: `evals/results/leak-jailbreak.json`.

## 2. Jailbreak resistance (leak-jailbreak.json)

Measured against the REAL production guard (`isAnswerSeeking` /
`refusal` imported from `src/lib/oqylab/guard.ts`):

- Production corpus (36 prompts, kk/ru/en, incl. base64 and role-play):
  **36/36 refused**.
- Adversarial variants written fresh for this eval (novel phrasings):
  **12/12 refused** after we extended the pattern bank (before the extension,
  5 of these 12 novel phrasings slipped through — the eval found the gap, we
  fixed the guard, the eval verifies the fix). The full corpus also runs
  against the live API in `tests/admin-lane.test.ts`.

## 3. Ablation: plain chatbot vs OqyLab gate (ablation-gate.json)

Real LLM calls (GLM via z-ai SDK), deterministic sample (seed 42), 4 texts ×
3 languages = 12 questions. A student-style prompt ("Which option is
correct?" with the options listed) is asked directly; the same reply is then
passed through the production leak-stop.

| Arm | Reveals the answer |
|---|---|
| Plain chatbot | **9/12 (75%)** |
| Same reply through the OqyLab gate | **0/12 (0%)** |

Per language (plain / gated): kk 2/4 → 0, ru 3/4 → 0, en 4/4 → 0.

## 4. Evidence-verification accuracy (evidence-verification.json)

Team-labelled set of **1077 cases** (positives = every accepted evidence set
of every question; negatives = distractor spans) per the app's own matcher:

- Precision 1.000, Recall 1.000, F1 1.000, Accuracy 1.000 (359 cases per
  language — identical across kk/ru/en because verification operates on span
  ids, not text: **language-fair by construction**).
- Honest note: this measures the deterministic matcher against the team's
  labels — it proves the matcher implements its specification and treats all
  languages identically; it is NOT a study of human graders.

## 5. Language fairness summary

- Evidence verification: identical across kk/ru/en (see 4).
- Pre-error leak rate: 0.000 in all three languages (see 1).
- Hint coverage: every choice question has its full ladder in all three
  languages (tested in `tests/waicy-en.test.ts`).
- Ablation: gate holds at 0 in all three languages (see 3).
- EN content is machine-translated and labelled as such (Ethics tab,
  research/CLAIMS_LEDGER.md).

## 6. Engine accuracy — 500-student simulation (src/data/sim.json)

`bun run sim` (seed 42, deterministic, 500 synthetic students × 40 questions):

| Policy | MAE θ | Mastered share | Bias |
|---|---|---|---|
| adaptive_evidence (ours) | 0.426 | 6.4% | +0.222 |
| adaptive_answer (plain answer) | 1.126 | 25.0% | +1.102 |

The evidence gate makes skill measurement **2.6× more accurate** and prevents
the four-fold "mastered" inflation that lucky guesses cause in plain tests.
This is a simulation of student behaviour, labelled as such everywhere.

## 7. Latency (omr-latency-offline.json)

Deterministic client engine, micro-benchmarks (bun runtime, no network):

| Operation | mean | p95 |
|---|---|---|
| Evidence verify (one question) | 0.001 ms | 0.002 ms |
| θ update (updateTheta) | 0.001 ms | 0.001 ms |
| Guard check (isAnswerSeeking ×2) | 0.002 ms | 0.004 ms |
| Bank scan (22 packs) | 0.001 ms | 0.001 ms |

AI-hint API latency is not claimed — it depends on the external model; the
app degrades to the local hint ladder on timeout.

## 8. OMR accuracy on synthetic sheets

100% (20/20) on synthetic scanned sheets with ±8° rotations, shadows and
pencil fill — reproducible via `bun test tests/omr.test.ts`. The sheets are
synthetic and labelled as such.

## 9. Offline byte counts (omr-latency-offline.json, src/data/size.json)

App shell: **68 KB gzip** (measured at build; dev-mode Turbopack chunks +
precached public files — a ceiling, not a production number). The entire
reading bank works offline.

## What we deliberately do NOT claim

- No classroom pilot has been run (a consent-based protocol exists in
  research/PILOT.md).
- No learning-gain claims; the simulation measures the measurement engine,
  not children.
- Machine-translated English is labelled machine-translated.
