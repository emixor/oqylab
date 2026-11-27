import { PrismaClient } from '@prisma/client'
import { SERVERLESS_DDL } from '@/lib/db-bootstrap'

// ============================================================
// OqyLab v2 — DB client.
//
// v2.1 (Vercel deployment support — ADDITIVE upgrade, local
// behaviour unchanged):
//   • datasourceUrl fallback: when DATABASE_URL is absent
//     (serverless), the client points at an ephemeral writable
//     /tmp SQLite file instead of throwing at env resolution.
//   • ensureSchema(): one-time idempotent DDL bootstrap so the
//     schema exists on serverless where no migration ever ran.
//     Skipped entirely in the sandbox/local dev (DATABASE_URL is
//     set and we're not on Vercel) → zero local impact; even if
//     it ran, every statement is `IF NOT EXISTS` (no-op).
//   • The $extends query hook makes every operation AWAIT the
//     bootstrap first (race-free first query on a cold start).
// ============================================================

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  oqylabSchemaReady: Promise<void> | undefined
}

// Local dev: DATABASE_URL from .env (file:.../db/custom.db).
// Serverless (Vercel): no filesystem DB → ephemeral /tmp SQLite.
const dbUrl =
  process.env.DATABASE_URL?.trim() || 'file:/tmp/oqylab-serverless.db'

const base =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ['query'],
    datasourceUrl: dbUrl,
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = base

// Bootstrap only where no migration step can exist. On Vercel
// (VERCEL=1) or when no DATABASE_URL was provided at all.
const needBootstrap = Boolean(process.env.VERCEL) || !process.env.DATABASE_URL

const schemaReady: Promise<void> =
  globalForPrisma.oqylabSchemaReady ??
  (globalForPrisma.oqylabSchemaReady = needBootstrap
    ? (async () => {
        for (const stmt of SERVERLESS_DDL) {
          await base.$executeRawUnsafe(stmt)
        }
      })().catch((err) => {
        // Allow a later retry instead of caching the rejection forever.
        globalForPrisma.oqylabSchemaReady = undefined
        throw err
      })
    : Promise.resolve())

export const db = base.$extends({
  query: {
    $allModels: {
      async $allOperations({ query, args }) {
        await schemaReady
        return query(args)
      },
    },
  },
})
