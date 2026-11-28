// ============================================================
// scripts/seed-ai-providers.ts — wire .env API keys into the
// app's AI layer (server-side DB registry, obfuscated at rest).
//
// Currently seeds:
//   • Firecrawl MCP server (web scrape/search tools for the
//     AI Tutor agent) from FIRECRAWL_API_KEY / FIRECRAWL_MCP_URL
//
// More env-keyed connectors/providers can be added here —
// providers with known endpoints go through upsertProvider();
// MCP servers through the McpServer table (HTTP transport).
//
// Usage:  bun run scripts/seed-ai-providers.ts
// Safe to re-run: upserts by URL, never duplicates.
// ============================================================

import { db } from "../src/lib/db";
import { encodeHeaders, refreshMcpServer } from "../src/lib/ai/mcp";

async function main() {
  const report: string[] = [];

  // ---------- Firecrawl MCP ----------
  const fcKey = process.env.FIRECRAWL_API_KEY?.trim();
  const fcUrl = process.env.FIRECRAWL_MCP_URL?.trim() || "https://mcp.firecrawl.dev/v2/mcp-oauth";
  if (fcKey) {
    const existing = await db.mcpServer.findFirst({ where: { url: fcUrl } });
    const row = existing
      ? await db.mcpServer.update({
          where: { id: existing.id },
          data: { headersJson: encodeHeaders({ Authorization: `Bearer ${fcKey}` }) },
        })
      : await db.mcpServer.create({
          data: {
            name: "Firecrawl",
            url: fcUrl,
            headersJson: encodeHeaders({ Authorization: `Bearer ${fcKey}` }),
          },
        });
    const status = await refreshMcpServer(row.id);
    report.push(
      `Firecrawl MCP: ${existing ? "refreshed" : "added"} → state=${status.state}${
        status.tools ? ` tools=${status.tools.length}` : ""
      }${status.error ? ` error=${status.error}` : ""}`
    );
  } else {
    report.push("Firecrawl MCP: skipped (FIRECRAWL_API_KEY not set)");
  }

  console.log("== seed-ai-providers ==");
  for (const line of report) console.log("  " + line);
  console.log("Done. Keys live obfuscated in the DB; UI: AI Tutor → Connections.");
}

main()
  .catch((e) => {
    console.error("seed failed:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
