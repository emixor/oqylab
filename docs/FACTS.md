# FACTS — sources and confidence tags

Only `VERIFIED-BRIEF` facts may appear on slides without a fresh check.

## VERIFIED-BRIEF (from the official case text, OrleuHack2026.md)

| Fact | Source | Status |
|---|---|---|
| PISA-2025: 22,680 Kazakhstani 15-year-olds from 643 schools participated | Official case brief | VERIFIED-BRIEF |
| Basic Level 2 reached: **52% science, 44% math, 36% reading** | Official case brief | VERIFIED-BRIEF |
| OECD average in science at basic level: **74%** | Official case brief | VERIFIED-BRIEF |
| "Two of three 15-year-olds cannot find needed information in a medium-difficulty text and draw a conclusion" | Official case brief (paraphrase of 36%) | VERIFIED-BRIEF |
| Urban–rural gap in math in PISA-2022: **18 points** | Official case brief | VERIFIED-BRIEF |
| Hackathon: online 25–27 Nov, deadline 27 Nov 23:00 Astana; final 29 Nov at QCS school, Turan Ave 39/1; ≤5 min pitch + 3–5 min Q&A; rubric 20/25/25/15/15 | Official regulations | VERIFIED-BRIEF |
| Rules 6.2/6.3: built during the hackathon; AI tools and libraries must be disclosed | Official regulations | VERIFIED-BRIEF |
| Phone-in-class restriction from 2026 (implied by case framing "no phones in class") | Case + brief context | VERIFIED-BRIEF (as product constraint) |

## REPORTED BY RESEARCH NOTES — verify before slides

- Reading mean ≈ 385 vs OECD ≈ 461; basic reading level OECD ≈ 69%
- ~47% of students use AI chat weekly; ~38% ask AI to shorten texts they should read (PISA-2025 student survey)
- Up to 47 pupils per class in Astana schools
- Phone-ban fines for parents (reported ≈ 5 MRP ≈ 21,625 ₸, repeat up to ≈ 86,500 ₸)
- Peer-learning culture ≈ 87% vs ≈ 51% OECD
- ~2/3 of Kazakhstani schools are rural

## KNOWN CONFLICTS — do NOT use unverified

- Astana seat deficit (≈20,863 vs 200–245 thousand)
- Reading city/village gap ("62 points" claim vs the only verified 18-point math gap)
- Starlink schools count (1,068 vs 1,729)
- The 176.2 bn ₸ literacy budget line

## Product-internal numbers (honest, measured at build time)

- Seed packs: 16 (8 plots × kk/ru); 80 tasks; 80/80 ladders pass the Leak Test
- Jailbreak corpus: 32/32 refusals correct
- OMR: synthetic samples (clean / shadow+tilt / noise+smudge) → QR round-trip ✓, bubbles 16/16 correct on the debug self-test; confidence ≈ 88%
- Sync packet: shown live in Пульс («N KB»), target < 5 KB per class
