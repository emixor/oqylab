// ============================================================
// Seed the content bank into SQLite (PisaText) — idempotent
// upserts. The seed packs ALSO live in the client bundle
// (offline-first); the DB rows serve class publishing and the
// server-side pack lookups. Run: bun run seed
// ============================================================

import { PACKS } from "../src/data/packs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  for (const pack of PACKS) {
    await db.pisaText.upsert({
      where: { id: pack.id },
      update: {
        data: JSON.stringify(pack),
        diagnostic: pack.diagnostic ?? null,
        passport: pack.passport ? JSON.stringify(pack.passport) : null,
      },
      create: {
        id: pack.id,
        data: JSON.stringify(pack),
        custom: false,
        diagnostic: pack.diagnostic ?? null,
        passport: pack.passport ? JSON.stringify(pack.passport) : null,
      },
    });
    console.log(`✓ ${pack.id}${pack.diagnostic ? ` (${pack.diagnostic})` : ""}`);
  }
  const total = await db.pisaText.count();
  console.log(`\nseeded: ${total} texts in the bank`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
