# WAICY 2026 — 4-minute Q&A cheat sheet (25 likely judge questions, honest answers)

**"What did you build yourself vs. use from third parties?"**
We built the entire evidence-first interaction model, the θ-IRT engine with the proof
gate, the leak-stop guard, the deterministic OMR scanner, the offline PWA shell, the
22-text content bank and all quality gates. Third-party: the GLM language model behind
hints/drafts/blind-solve (server API), neural TTS voices, and the Next.js/React stack.

**"How do you know it works?"**
Measured, reproducible numbers: 500-student simulation (seed 42) — evidence-gated
scoring MAE 0.426 vs 1.126 plain-answer (2.6×); zero answer leaks across every text ×
language (492 suspects per language); 36/36 production jailbreak prompts + 12/12 fresh
adversarial variants refused; OMR 100% on 20 synthetic sheets; real-LLM ablation —
plain chatbot revealed answers 9/12 times, through our gate 0/12. All in /evals.

**"What if the AI is wrong?"**
Hints point at where to look; a wrong hint costs time but cannot leak the answer (the
leak-stop re-checks every draft server-side). AI drafting has teacher approval before
publishing. If the AI is unreachable, everything falls back to deterministic local
behaviour — the lesson never blocks.

**"Privacy of children?"**
No real names anywhere: every learner is a generated pseudonymous code. Printed sheets
carry anonymous sheet numbers. Nothing personal goes to the LLM. OMR photos are deleted
after scanning (logged). No accounts, no ads, no tracking.

**"Why does the answer never appear? Isn't that frustrating?"**
That is the product's core design: the AI's unique ability is used to coach, not to
solve. The hint ladder gives three levels of "where to look". In our ablation, a plain
chatbot just gave the answer 75% of the time — that is the behaviour we replace.

**"Is the English content machine-translated?"**
Yes — labelled as such in the app (Ethics & Limits tab) and in our claims ledger. The
product's primary languages are Kazakh and Russian; English was added for judges.

**"PISA numbers — source?"**
OECD PISA-2025 results (Kazakhstan country note): 36% of 15-year-olds reached baseline
reading (math 44%, science 52%); verified via accessible reporting of the OECD
publication — evidence URLs in research/CLAIMS_LEDGER.md. The 69% OECD-average figure
needs manual re-verification, so we say "below the OECD average" instead.

**"Offline claim — proof?"**
The airplane-mode toggle really blocks outgoing fetch and counts blocked bytes; the
app shell is 69 KB gzip (measured at build, src/data/size.json); the entire text bank
runs client-side. The demo video shows airplane mode ON.

**"What's θ? Is this real psychometrics?"**
θ is a learner-skill parameter updated by an IRT-style engine with an evidence gate
(understood / guessed / evidence-only outcomes). Our MODEL.md documents the formula
and its measured deviation; the simulation validates measurement accuracy.

**"Did you run a pilot in a school?"**
No. A consent-based 8-week protocol exists (research/PILOT.md) but has not been run —
we do not claim learning gains. Everything shown is a labelled simulation or a
deterministic measurement.

**"How does the OMR work without neural networks?"**
Corner markers, adaptive thresholds, rotation estimation — deterministic computer
vision, tested on 20 synthetic scanned sheets with ±8° rotations, shadows and pencil
fill. Ambiguous marks are reported as "doubtful", never silently guessed.

**"What are the traps?"**
Six named misconception types: word match, near detail, outside knowledge,
overgeneralizing, opposite meaning, table misread. Every distractor is tagged; the
teacher sees a trap ranking; students get corrective feedback after wrong picks.

**"How is feedback after a wrong answer not a leak?"**
Corrective feedback may reference the correct fact by design — after the mistake —
to repair the misconception. Pre-error surfaces (hints, SMS, debates) are leak-free
(0/492 per language). The proof step still requires the student to find the evidence.

**"Language fairness?"**
Verification is language-independent (span ids), so kk/ru/en get identical treatment;
leak rates are 0 in all three; the hint ladder exists in all three. EN content is
machine-translated and labelled.

**"What did the AI coding assistants do?"**
Boilerplate code and translations; all architecture, pedagogy, prompts, tests and
measurements are the team's decisions and work — we keep that separation explicit
(this document and the AI-usage explanation both state it).

**"Why grades 7-9?"**
The case brief targets functional reading for middle school, and PISA tests
15-year-olds (grade ~9). The engine adapts item difficulty within that band.

**"What happens with no teacher?"**
Everything works standalone for a student on a shared phone: the full library, proof
cycles, family mode with read-aloud, and SMS-style offline hints.

**"Can students game it?"**
They can share proof quotes without reading — we raise the cost (reason step, trap
taxonomy) and measure "guessed without trace" instead of hiding it. Gaming is visible
to the teacher as a heatmap pattern.

**"Unintended consequences you considered?"**
Teacher over-trust of the heatmap (mitigated: data volume + confidence shown);
screen-time vs phone-ban policies (works offline, prints to paper); machine
translation quality (labelled); over-reliance on simulated evidence (no pilot claims).

**"Accessibility?"**
Keyboard navigation, ARIA labels, 44px touch targets, dark mode, reduced-motion
friendly transitions, tested at 360px width. Not yet audited with blind users —
stated as a limitation.

**"Scalability?"**
Static PWA + serverless API; the heavy part (engine, bank) runs client-side, so a
school's bandwidth needs are one install per device, then offline.

**"Roadmap?"**
Consent-based school pilot; native-speaker review of content; more languages; teacher
training materials; district analytics with privacy review.

**"How much does it cost?"**
Zero for schools: no accounts, no server required for the student experience; AI
features are optional and server-side.

**"What would you do differently?"**
Start the pilot protocol earlier and design for English from day one rather than
adding it later — we learned that localization is not just translation.

**"Where can we try it?"**
The demo link and GitHub are in submission_config.json (placeholders until the team
fills them); the Judge Quick Tour (?event=waicy) walks the whole product in 60
seconds.
