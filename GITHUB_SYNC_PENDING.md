# GITHUB_SYNC_PENDING.md — state of the GitHub sync (2026-11-29 ~18:35 UTC)

## What is DONE

1. **Vercel deploy — UPDATED & LIVE** (v2.2, all 24 routes, 18.6MB lean upload)
   - URL: https://speedy-harp-mf48i9o.tmp.now
   - Claim link (to make it permanent): https://vercel.com/claim-deployment?code=8ce040da-8337-476c-87a3-221a228986fa
     (anonymous deploys live ~59 min; if expired, redeploy in ~1-2 min:
     `bunx vercel deploy --temporary --yes --env OQYLAB_AI_MOCK=1 --env DATABASE_URL=file:/tmp/oqylab.db`)
   - Details recorded in DEPLOYMENT.md
2. **GitHub security fix — DONE**: `.env` removed from the public repo
   (remote commit `1714844`; it contained only a local SQLite URL — no secrets leaked)
3. **Sync plan — PREPARED**: 242 text files split into 20 dependency-consistent,
   priority-ordered batch lists (below). All blob-verified sources of truth:
   working tree = local `main` = commit `8821a16` (tree is clean).

## What is BLOCKED (why this file exists)

The GitHub plugin connection died mid-task (~18:12 UTC): every GitHub tool call
fails (even `get_me`), while the Vercel plugin works fine — GitHub-specific
failure. First failure happened on the first large `push_files` call; likely
the plugin's MCP server crashed or its connection dropped.

**241 text files remain unpushed.** 405 binary files (images/videos/DBs/onnx/
mp4s/PNGs/PDFs) can NEVER be pushed through the text-only GitHub API — they
require a native `git push` (see Option A).

## How to complete the sync — two options

### Option A — native git push (RECOMMENDED: pushes ALL files incl. binaries, exact history)

From any machine with GitHub credentials for `emixor`:

```bash
cd /home/z/my-project
git pull --rebase origin main   # replays our 14 commits over the remote .env-deletion;
                                # the local .env-untracking commit becomes empty → dropped
git push origin main
```

### Option B — plugin push (text-only, no binaries; reconnect plugin first)

Reconnect the GitHub plugin (Plugins page), then ask the agent:
"continue the GitHub push per GITHUB_SYNC_PENDING.md".
Push batches via `push_files` (owner=emixor, repo=oqylab, branch=main) in the
order below, ≤4 files per call (large payloads may have crashed the plugin).
Verify after: `git fetch origin && git diff --name-status origin/main main`
(remaining diffs must be exactly: the 405 binaries + 3 PDFs + unpushed batches).

## Batch plan (priority order; content source = working tree at commit 8821a16)

| # | batch file | contents | files | size |
|---|---|---|---|---|
| G1 | b01.txt | root configs (.env.example, .gitignore, .vercelignore, dev.pid, eslint, next.config, tsconfigs, version.json, package.json, prisma schema, DEPLOYMENT.md, sw.js, demo srt) | 14 | 37KB |
| G2 | (NEW src part 1) src/lib/ai/** — multi-provider AI engine | 13 | 132KB |
| G3 | (NEW src part 2) src/app/api/ai/** — 8 agent routes | 8 | 40KB |
| G4 | (NEW src part 3) NEW tutor+waicy components: AgentPanel, ConnectionsSheet, agentApi, agentDispatcher, EthicsTab, JudgeQuickTour, UnderHoodTab | 7 | 90KB |
| G5 | (NEW src part 4) en.json + src/data/packs/index.ts (push as a pair), uistore.ts, waicy.ts, db-bootstrap.ts | 5 | 150KB |
| G6 | b02.txt | src/lib/oqylab (first half) | 15 | 200KB |
| G7 | b03.txt | src/lib/oqylab (second half) | 15 | 81KB |
| G8 | b06.txt | src/app (modified routes) | 16 | 82KB |
| G9-G12 | b07/b08/b09/b10_components.txt | src/components (modified) | 30 | 604KB |
| G13 | b12.txt | docs/qa md + evals + scripts | 24 | 130KB |
| G14 | b11_evidence.txt | docs/qa evidence txt + research | 4 | 219KB |
| G15 | b15.txt | tests + waicy_submission text + upload/Master_QA.md | 20 | 216KB |
| G16-17 | b13/b14.txt | video-build text (scripts, srts, jsons) | 74 | 251KB |
| G18 | b16.txt | bun.lock (334KB — single large file) | 1 | 327KB |
| G19-21 | b17-b21.txt | tool-results (research transcripts) | 9 | 588KB |

Original batch lists (one path per line) are kept in `/tmp/batches/` (may not
survive a reboot — the authoritative list is: `git diff --name-status origin/main main`
filtered to text files: `comm -23 <(git diff --name-status -M origin/main main | grep -E "^[AM]" | cut -f2 | sort) <(git diff --numstat origin/main main | awk '$1=="-"{print $3}' | sort)` minus `*.pdf`).

## Byte-exactness rules for plugin pushes (critical)

- Copy content CHARACTER-FOR-CHARACTER (cat the file, emit exactly what cat shows)
- `public/version.json` ends WITHOUT trailing newline (last char is `}`)
- `eslint.config.mjs` lines 18/26/30 contain exactly 4 spaces (not empty lines)
- `.zscripts/dev.pid` = "1077\n"
- Preserve all Unicode (Cyrillic/Kazakh/em-dashes/guillemets)
- Verify per file after push: local `git hash-object <file>` vs remote blob SHA
  (`git rev-parse origin/main:<file>` after `git fetch`)
