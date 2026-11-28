# WAICY GAP ANALYSIS — OqyLab vs the official rubric (honest audit, Nov 28, 2026)

Scores are OUR estimates against the official WAICY 2026 rubric wording
(research/WAICY_DOSSIER.md §B). They are NOT WAICY's scores. "Before" = state at
commit ba1c548 (v0 package). Evidence paths point at files/tests that exist.

## Scorecard (estimate, /100)

| Criterion | Max | Before | After (final QA) | Notes |
|---|---|---|---|---|
| Artificial Intelligence (Five Big Ideas, unique abilities) | 25 | 13 | 22 | A1–A4 done: Big Ideas page in-app, ablation 9/12 vs 0/12, evals committed |
| Technical Skills | 25 | 17 | 22 | T1–T4 done: architecture page, /evals, latency measured, 284 tests |
| Problem Statement | 10 | 8 | 9 | P1–P2 done: verified facts only on EN deck (36/44/47%, 1/3 schools) |
| Design | 10 | 7 | 9 | D1–D3 done: full EN locale, 360px verified, dark mode, judge tour UX |
| AI Ethics | 10 | 7 | 9 | E1–E3 done: Ethics & Limits page incl. unintended consequences |
| Presentation & Communication | 10 | 5 | 9 | C1–C4 done: EN pitch+demo videos (ASR-verified), Q&A cheat sheet |
| Originality & Creativity | 10 | 8 | 9 | O1–O2 done: built-vs-third-party explicit in-app + PDF |
| **Total (estimate)** | 100 | **65** | **79** | our estimate, not WAICY's |

## Criterion-by-criterion audit

### A. Artificial Intelligence (/25) — before 13
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| A1 | AI used for hints (leak-stop tested: tests/ladder-leak, tests/admin-lane), pack drafting (AI Studio + blind-solve gate), server-only via z-ai SDK (src/app/api/oqylab/*) | Judges see none of this framed as AI; no Five Big Ideas mapping anywhere in the app or deck | "AI Under the Hood" page + Big-Ideas slide + rubric-language framing (leverage AI's unique ability = the proof gate) | M | P0 |
| A2 | Evidence gate separates understood/guessed (engine.ts, sim.json: MAE 0.426 vs 1.126) | Number lives in research docs and pitch tab, not measured *live* for judges; no committed eval artifacts in one place | /evals directory with scripts + committed JSON outputs; live "run evals" display | M | P1 |
| A3 | Language fairness: kk/ru content; jailbreak tests trilingual | No measured kk-vs-ru-vs-en comparison | Language-fairness eval on same items | M | P1 |
| A4 | Blind-solve (AI tries to cheat the pack) exists as an API + tests | Not visible; not quantified as leak-rate ablation vs plain chatbot | Ablation eval: plain LLM answers vs OqyLab gate leak rate | M | P1 |

### T. Technical Skills (/25) — before 17
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| T1 | Offline PWA with measured size (size.json ~68 KB gzip), service worker, airplane toggle that really blocks fetch; 278 passing tests; deterministic OMR 100% on synthetic sheets | All good; needs EN-language test coverage + a one-page architecture statement in-app | Architecture page (part of AI Under the Hood) | S | P0 |
| T2 | Reproducible scripts (qa:packs, sim, size) with committed outputs | Not packaged for judges; no single "eval report" | /evals + EVAL_REPORT.md in AdditionalMaterials | S | P1 |
| T3 | zod schema shared client/server; referential integrity superRefine | — | keep | — | — |
| T4 | Latency of AI calls not measured/advertised | no numbers | latency eval (mock + real path timings) | S | P1 |

### P. Problem Statement (/10) — before 8
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| P1 | PISA 36% baseline verified (CLAIMS_LEDGER E1); offline need verified via E5 | Deck says "504 schools <16 Mbps" (E4 unverified); EN materials missing | Use only E1/E2/E5 in EN materials; label sources on slides | S | P0 (slides) |
| P2 | Local problem (Kazakhstan reading + rural connectivity), multi-front impact story exists in RU pitch | Not in English anywhere | EN deck + EN demo content | M | P0 |

### D. Design (/10) — before 7
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| D1 | Strong visual language (ink borders, stamps, Caveat handwriting), light/dark, mobile bottom nav, 44px targets mostly | No EN locale (design breaks for judges who choose English); some long-list scroll areas unstyled; reduced-motion not respected everywhere | EN locale pass + a11y pass (contrast, ARIA, focus, reduced motion, 360px) | M | P0/P2 |
| D2 | Audio design: TTS read-aloud, stamp sounds in pitch | — | keep | — | — |
| D3 | 360px layout untested; Lighthouse/axe not run | unknown state | run + fix | S | P2 |

### E. AI Ethics (/10) — before 7
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| E1 | Pseudonymous identity (no names), server-only AI, photo-deletion log (OMR), CSV injection guards, jailbreak refusal policy, honest disclaimers (PRE/POST not proof, demo labeled) | Scattered across docs; no single Ethics & Limits page; "unintended consequences" (top band) never articulated | Ethics & Limits page: privacy design, bias/fairness, teacher-in-the-loop, failure modes, what AI never does, misuse handling, honest limits + unintended consequences | S | P0 |
| E2 | Language fairness intent (kk-first) | not measured | A3 eval | M | P1 |
| E3 | Children's privacy design is strong (codes not names) | — | state it explicitly with links to code | S | P0 |

### C. Presentation & Communication (/10) — before 5
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| C1 | Excellent RU pitch deck in-app (PitchTab) + 2:28 RU video | Everything is Russian for judges; WAICY requires EN or EN-subtitled | EN locale for Pitch/Jury tabs; EN-narrated videos; EN subtitle version of existing video (done in v0) | L | P0 |
| C2 | Jury stage kit with 5:00 timer | Great for live Q&A but kk/ru only | EN variant | M | P0 |
| C3 | Q&A prep: research/DEFENSE.md (20 questions RU) | Not EN; not judge-question-shaped for WAICY | 25-question EN cheat sheet with honest answers | S | packaging |
| C4 | Judge onboarding: none — a judge opening the app lands in onboarding in Kazakh | A judge cannot self-tour in 60s | "Judge Quick Tour" one-click guided path | M | P0 |

### O. Originality & Creativity (/10) — before 8
| # | Current evidence | Gap | Fix | Effort | Priority |
|---|---|---|---|---|---|
| O1 | Proof-gated reading machine is distinctive; trap taxonomy; SMS simulator; contrast theatre | "Own contribution vs third-party" separation not explicit in-app | Built-by-us vs third-party section in AI Under the Hood + Description PDF | S | P0 |
| O2 | — | — | keep | — | — |

## Hard non-goals (guardrails)
- Órleu mode (default kk/ru + Órleu footer) must keep working; WAICY features
  behind `?event=waicy` or EN language choice (rule 2 of the brief).
- No invented pilots/users/testimonials (rule 1); every number → CLAIMS_LEDGER.
- ADDITIVE only: no removal of existing tabs/features.

## Priority order if time runs short
P0: EN locale + WAICY mode + Judge Quick Tour + AI Under the Hood + Ethics page
→ packaging (videos + PDFs) → P1 evals → P2 a11y → P3 delighters.
