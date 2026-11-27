# PRIVACY — data inventory

Iron Law 4: no real names ever on any server, sync payload or QR.

| Data | Where it lives | Leaves the device? |
|---|---|---|
| Student profile (pseudonym, ratings, streak) | localStorage on the student's device | Never |
| Teacher class (name, pseudonym roster, region) | localStorage on the teacher's device | Never |
| "Pseudonym → real name" mapping | **does not exist** — the roster IS pseudonyms; a teacher may keep names on paper | Never |
| Attempts / heatmaps / traps | localStorage | Only as an anonymised aggregate in the district view (school × skill averages, no children) |
| Photos of answer sheets | In-memory canvas; wiped immediately after the teacher confirms (visible purge log) | Never |
| QR payload | `{"t":"tusin","p":"<pseudonym>","c":"<class prefix>"}` — pseudonym only | Decoded locally by jsQR |
| Socratic chat messages | Sent to `/api/socratic` with the passage + question (no correct answer, no names) | Yes, transient; no storage |
| Studio text | Sent to `/api/compile-pack` when online | Yes, transient; no storage |
| District stats | SQLite `SchoolStat`: school name, region, three skill averages | Public demo data (no children) |

## What a "Data Safety Receipt" would show

Sync packet per class (shown live in Пульс): `{pseudo, packId, skill, trapId?, rubricScore, ts}` — measured < 5 KB. No names, no photos, no raw answers.

## Photos purge log

Every confirmed scan appends a visible line "HH:MM:SS · <pseudonym> · photos deleted". The raw image never enters any store.
