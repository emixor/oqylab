// ============================================================
// OqyLab v2 — serverless SQLite bootstrap (ADDITIVE, v2.1).
//
// Why: on Vercel (or any serverless host) there is no migration
// step and only /tmp is writable, so Prisma points at an empty
// SQLite file there. This module recreates the schema at runtime
// with idempotent `CREATE ... IF NOT EXISTS` statements generated
// from prisma/schema.prisma (via `prisma migrate diff --from-empty`).
//
// Safety contract:
//   • Local dev / sandbox: never runs (see db.ts — bootstrap is
//     skipped when DATABASE_URL is provided AND we are not on
//     Vercel), so local behaviour is 100% unchanged.
//   • If it DOES run against an already-migrated DB, every
//     statement is a no-op thanks to IF NOT EXISTS.
//   • Data is ephemeral per serverless instance by design — the
//     app is offline-first; the server DB is only a sync target.
// ============================================================

/** Exact DDL from `prisma migrate diff --from-empty --to-schema-datamodel`, made idempotent. */
export const SERVERLESS_DDL: string[] = [
  // ---- Attempt (graded answers, idempotent chunked sync) ----
  `CREATE TABLE IF NOT EXISTS "Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "textId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "score" REAL NOT NULL,
    "hints" INTEGER NOT NULL,
    "answer" TEXT,
    "ts" BIGINT NOT NULL,
    "outcome" TEXT,
    "evidenceOk" INTEGER,
    "reasonOk" BOOLEAN,
    "confidence" INTEGER,
    "firstTry" BOOLEAN NOT NULL DEFAULT true,
    "withHelp" BOOLEAN NOT NULL DEFAULT false,
    "diagnostic" TEXT,
    "trap" TEXT,
    "classCode" TEXT,
    "demo" BOOLEAN NOT NULL DEFAULT false
  )`,
  // ---- PisaText (content bank, JSON pack v2) ----
  `CREATE TABLE IF NOT EXISTS "PisaText" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "data" TEXT NOT NULL,
    "custom" BOOLEAN NOT NULL DEFAULT false,
    "diagnostic" TEXT,
    "passport" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- ClassRoom (zero-network class transfer) ----
  `CREATE TABLE IF NOT EXISTS "ClassRoom" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "teacherKeyHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- ClassPack ----
  `CREATE TABLE IF NOT EXISTS "ClassPack" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- Student (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "grade" INTEGER NOT NULL,
    "lang" TEXT NOT NULL,
    "classId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- Club (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "Club" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "book" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- ClubMessage (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "ClubMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "ts" BIGINT NOT NULL
  )`,
  // ---- ReadingLog (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "ReadingLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "ts" BIGINT NOT NULL
  )`,
  // ---- Quiz (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "Quiz" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "questions" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  // ---- QuizAttempt (v1 contract) ----
  `CREATE TABLE IF NOT EXISTS "QuizAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quizId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "ts" BIGINT NOT NULL
  )`,
  // ---- Indexes (names match Prisma's own migration output) ----
  `CREATE INDEX IF NOT EXISTS "Attempt_studentId_ts_idx" ON "Attempt"("studentId", "ts")`,
  `CREATE INDEX IF NOT EXISTS "Attempt_classCode_studentId_idx" ON "Attempt"("classCode", "studentId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ClassRoom_code_key" ON "ClassRoom"("code")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ClassPack_classId_packId_key" ON "ClassPack"("classId", "packId")`,
];
