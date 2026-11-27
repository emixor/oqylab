# KNOWN LIMITATIONS — stated plainly

1. **Kazakh content needs native review.** All 8 Kazakh packs carry `needs_native_review`. Simple syntax was preferred over risky calque, but only a native speaker may approve (Iron Law 5). Until then, badges stay visible.
2. **OMR is verified on synthetic scans.** The pipeline (fiducials → homography → ink ratio → QR round-trip) is real and deterministic, and all three perturbed samples (rotation/shadow/noise/smudge) decode correctly. Real-phone photos of real prints depend on lighting and camera: the UI guides retakes ("too dark") and falls back to teacher confirmation. A real print + real photo test is in HUMAN_TODO.
3. **PWA service worker is not registered in this dev preview** (hot-reload conflicts). The manifest is present; production builds add the offline shell. Offline-first is demonstrated via local data + the airplane toggle (0 B network).
4. **Open answers are rubric-scored by the teacher**, not by a vision model — a deliberate human-in-the-loop choice (Iron Law 8); VLM grading is roadmap.
5. **The sync codec shows size but does not upload.** The <5 KB packet is generated and displayed; a real sync backend is post-hackathon (the district API is the seed of it).
6. **SMS-Ойлан is a simulator** with a "copy SMS" button; a real GSM/Twilio gateway is roadmap, clearly labelled in the UI.
7. **One demo class shape.** Jury Mode generates 32 pupils with realistic error profiles around one pack; multi-week growth (diagnostics A/B, twin classes) is designed in the engine (`buildLessonPlan`, attempts by source) but not yet visualised as a dedicated screen.
8. **Duel scoring is manual** (teacher keys tallies) — by design, phones are banned in class.
