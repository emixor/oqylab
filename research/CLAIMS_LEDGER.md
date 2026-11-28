# CLAIMS_LEDGER — every number that appears in UI / slides / videos

Rule: a claim is either (a) computed by a script in this repo (command listed,
output committed), (b) read from an accessible external source (URL + date read),
or (c) UNVERIFIED and must not appear in new materials without a label or manual
verification. Status legend: VERIFIED-SCRIPT | VERIFIED-SRC | MANUAL-VERIFY | DROPPED.

## External facts

| # | Claim (EN wording to use) | Status | Evidence |
|---|---------------------------|--------|----------|
| E1 | Only 36% of 15-year-olds in Kazakhstan reached the baseline level (PISA Level 2) in reading in PISA-2025 (math 44%, science 52%) | VERIFIED-SRC | bes.media article (2026-09-08) summarizing OECD PISA-2025 results: «Его преодолели 52% учащихся по естествознанию, 44% – по математике и только 36% – по чтению». URL: https://bes.media/amp/pisa-2025-pokazalo-silnye-i-slabye-storony-kazahstanskih-shkolnikov/ (read 2026-11-29). Primary source: OECD PISA 2025 Vol. I Kazakhstan country note — https://www.oecd.org/en/publications/2026/09/pisa-2025-results-volume-i-country-notes_88d1164e/kazakhstan_3796da3b.html (HTTP 403 from this environment; URL recorded in team research upload) |
| E2 | Kazakhstan results remain below the OECD average in reading/math/science | VERIFIED-SRC | same bes.media article («их результаты остаются ниже среднего уровня ОЭСР, следует из доклада организации») |
| E3 | "Twice below the OECD average" / "36% vs 69%" (specific 69% figure) | MANUAL-VERIFY | 69% OECD-average reading-baseline figure needs the OECD country note (403-blocked here). Use E2 wording instead, or verify 69% manually before using |
| E4 | 504 schools have internet below 16 Mbps | MANUAL-VERIFY (effectively DROPPED for new materials) | Figure appears in team research (research/DEFENSE.md, upload/MASTER-PROMPT.md) but no traceable URL was found in uploads, and it is not re-verifiable from this environment. New English materials use E5 instead |
| E5 | As of early 2024, 69.6% of Kazakhstan's schools were covered by high-speed internet (per the Ministry of Enlightenment) — i.e. roughly a third are not | VERIFIED-SRC | vanya-sport.kz article citing Минпросвещения РК: «на начало 2024 года высокоскоростным интернетом охвачены 69,6% школ страны». URL: https://www.vanya-sport.kz/post/интернет-в-школах-ожидание-и-реальность (read 2026-11-29). Article also notes the official norm is 20 Mbps |
| E6 | Kazakhstani teens report using AI chatbots for schoolwork weekly at rates similar to the OECD average (47% vs 46%) | VERIFIED-SRC | same bes.media article (PISA-2025 well-being/tech-use findings) — usable for "kids already use AI" framing |
| E7 | WAICY 2026 rules/deadline (Nov 29, 5PM ET; 3-min presentation + 3-min demo; 250+250 words; folder naming; rubric 50/50) | VERIFIED-SRC | waicy.org guidebook PDF (uploaded) + waicy.org/rubrics + /waicy-2026/ (read 2026-11-29) |

## Measured in-repo numbers (script -> committed output)

| # | Claim | Status | Command | Output |
|---|-------|--------|---------|--------|
| M1 | App shell weight ≈ 68 KB gzip (exact number from size.json) | VERIFIED-SCRIPT | `bun run size` | `src/data/size.json` (committed). NOTE: re-run after WAICY changes; the number shown anywhere must match the last run |
| M2 | Evidence-gated adaptive engine: MAE 0.426 vs 1.126 plain-answer (2.6×) and mastered-share 6.4% vs 25% (4× inflation) on a 500-student simulation, seed 42 | VERIFIED-SCRIPT | `bun run sim` | `src/data/sim.json` |
| M3 | Content bank QA: N/N packs pass zod + answer-balance + length-cue gates (length-cue ≤ 35%) | VERIFIED-SCRIPT | `bun run qa:packs` | `src/data/qa.json` (re-run to refresh N after EN additions) |
| M4 | Hint ladder leak tests: all packs × locales leak-free | VERIFIED-SCRIPT | `bun test tests/ladder-leak.test.ts` | test run output (278 tests total pass baseline 2026-11-29) |
| M5 | Jailbreak resistance: 36 prompts (kk/ru/en) recognized and refused | VERIFIED-SCRIPT | `bun test tests/admin-lane.test.ts` | test run output |
| M6 | OMR accuracy 100% on 20 synthetic sheets (rotations ±8°, shadows, pencil; synthetic data labeled as such) | VERIFIED-SCRIPT | `bun test tests/omr.test.ts` | test run output |
| M7 | Test suite: 278 tests / 0 fail (baseline before WAICY work) | VERIFIED-SCRIPT | `bun test` | 2026-11-29 run |
| M8 | WAICY evals — all in /evals with committed outputs | VERIFIED-SCRIPT | see /evals/EVAL_REPORT.md | evals/results/*.json |
| M9 | Pre-error answer-leak rate = 0 across kk/ru/en (492 suspects each) | VERIFIED-SCRIPT | `bun run evals/run-leak-jailbreak.ts` | evals/results/leak-jailbreak.json |
| M10 | Jailbreak refusal: production corpus 36/36, fresh adversarial variants 12/12 (guard extended after eval found 5 gaps) | VERIFIED-SCRIPT | `bun run evals/run-leak-jailbreak.ts` | evals/results/leak-jailbreak.json |
| M11 | Ablation (real LLM, 12 questions ×3 langs): plain chatbot reveals 9/12; through OqyLab gate 0/12 | VERIFIED-SCRIPT | `bun run evals/run-ablation-gate.ts` | evals/results/ablation-gate.json |
| M12 | Evidence verification: 1077 team-labelled cases, P/R/F1 1.000, identical per language | VERIFIED-SCRIPT | `bun run evals/run-evidence-verification.ts` | evals/results/evidence-verification.json |
| M13 | Engine micro-latencies (0.001–0.004 ms p95) + offline 68 KB gzip | VERIFIED-SCRIPT | `bun run evals/run-omr-latency-offline.ts` | evals/results/omr-latency-offline.json |

## Labels required wherever shown

- All simulated data (500-student sim, demo class, synthetic OMR sheets) must be
  labelled "simulation / synthetic" at the point of display.
- PISA and connectivity figures must carry their source label on the slide
  (e.g. "PISA-2025, OECD country note" / "Ministry of Enlightenment, 2024").
- Anything from this table marked MANUAL-VERIFY must NOT appear in final
  submission materials until manually verified by the team.

## Changelog

- 2026-11-29: ledger created. E1/E2/E5/E6 verified from accessible sources this
  session; E3/E4 marked manual-verify; M1-M7 baseline recorded.
- 2026-11-29 (final QA): slide 2 of the EN pitch deck now shows ONLY verified
  facts (36% / 44% / 47% AI-weekly / ~1/3 schools / "below OECD average"). The
  unverified 69%, 18-37 and 504 figures were REMOVED from all new WAICY
  materials. They remain in the older Russian Orleu deck (which predates this
  rule) and need manual verification if that deck is ever re-used.
- 2026-11-29 (incident fix, commit fab6dcb): "website not working" for
  returning visitors. Root cause: /sw.js was registered unconditionally
  (including dev), and its 3s navigation timeout is shorter than dev
  recompiles (11s+) — returning browsers got a stale cached shell referencing
  dead chunks. Fix: SW registration is now production-only with a dev
  self-heal (unregister + purge oqylab-shell-*); sw.js hardened (no-timeout
  network retry before 503, background shell refresh, OQYLAB_PURGE message
  handler); APP_VERSION 2.1.0 → 2.2.0 so SHELL_VERSION
  oqylab-shell-ef95e94ea712 forces stale-bucket purge. Offline-first behavior
  in production unchanged; airplane-mode demo is a fetch-guard simulation and
  never needed the real SW. Verification: 284/284 tests pass (M7 count updated
  from 278 — WAICY tests added), eslint clean, sw:check OK, browser-verified
  with 0 errors at desktop + 360px. M1 re-measured: 69 KB gzip (up from 68
  after EN additions).

## Changelog (video v3, final package)

- 2026-11-29 (video v3): both WAICY videos rebuilt from scratch. Presentation
  161.7s / demo 132.0s (ffprobe, ≤175s build assert). Narration: DeepGram
  Aura-2 (en) + edge-tts Daulet (kk line). Captions: DeepGram nova-3 word
  timings aligned to the script (OECD spelled "O E C D" in narration for
  clarity). Demo = ONE live Playwright recording of the real app (English,
  ?event=waicy) with custom cursor overlay, sliced by a logged timeline —
  no mock states. Motion design: Ken Burns zoompan, progress bar (drawbox),
  fades, synthesized ambient music bed, loudness −16 LUFS. Verification:
  ffprobe duration/frame checks, decode spot checks clean, AI
  video-understanding pass on contact sheets (cursor/captions/progress bar
  confirmed visible; no black-frame or freeze defects beyond the intended
  0.45s fade-in), ASR intelligibility pass (z-ai ASR on 28s samples from
  both videos matches the scripts). Commands: video-build/gen_tts_final.py,
  video-build/record_demo.ts, video-build/build_final_video.py,
  waicy_submission/build_final.py. M1 unchanged at 69 KB (the demo narration
  says "sixty-nine kilobytes" and matches src/data/size.json).
