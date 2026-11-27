import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { packWithRefs, type Pack } from "@/lib/oqylab/schema";
import { packById } from "@/data/packs";

export const runtime = "nodejs";

// ============================================================
// /api/oqylab/packs (W10)
//   POST {classCode, packId, pack?} → publish (≤30). When a full
//   `pack` JSON is provided (AI Studio draft), it is validated
//   server-side with the SAME zod schema and stored in PisaText
//   (custom:true, passport method "ai+human").
//   GET ?class=ABC-123 → { packs: [seed ids], customPacks: [Pack] }
//   — students see custom packs with the «ИИ сгенерировал ·
//   учитель проверил» badge (passport carries the provenance).
// ============================================================

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const classCode = String(body.classCode ?? "").toUpperCase().trim();
    const packId = String(body.packId ?? "").trim();
    if (!classCode || !packId) return NextResponse.json({ ok: false, error: "NO_SOURCE" });

    const room = await db.classRoom.findUnique({ where: { code: classCode } });
    if (!room) return NextResponse.json({ ok: false, error: "NOT_FOUND" });

    const count = await db.classPack.count({ where: { classId: room.id } });
    if (count >= 30) return NextResponse.json({ ok: false, error: "TOO_MANY_PACKS" });

    // custom pack: validate with the shared schema before storing
    if (body.pack && !packById(packId)) {
      const parsed = packWithRefs.safeParse({ ...(body.pack as object), id: packId, version: 2 });
      if (!parsed.success) {
        return NextResponse.json({
          ok: false,
          error: "PACK_INVALID",
          issues: parsed.error.issues.map((i) => i.message).slice(0, 8),
        });
      }
      const pack = parsed.data as Pack;
      // blind-solve provenance from the client gate (W3): the teacher
      // must run the gate before publish; AI-unavailable stays honest
      const blindSolve =
        body.blindSolve && typeof body.blindSolve === "object"
          ? {
              match: Number(body.blindSolve.match ?? 0),
              total: Number(body.blindSolve.total ?? 0),
              solved: body.blindSolve.solved === true,
            }
          : null;
      await db.pisaText.upsert({
        where: { id: packId },
        update: {
          data: JSON.stringify(pack),
          ...(blindSolve ? { passport: JSON.stringify({
            round: `studio-${Date.now()}`,
            method: "ai+human",
            blindSolve,
            proofread: "auto",
            note: {
              kk: "ИИ жасады · мұғалім тексерді",
              ru: "ИИ сгенерировал · учитель проверил",
            },
          }) } : {}),
        },
        create: {
          id: packId,
          data: JSON.stringify(pack),
          custom: true,
          passport: JSON.stringify({
            round: `studio-${Date.now()}`,
            method: "ai+human",
            blindSolve,
            proofread: "auto",
            note: {
              kk: "ИИ жасады · мұғалім тексерді",
              ru: "ИИ сгенерировал · учитель проверил",
            },
          }),
        },
      });
    }

    await db.classPack.upsert({
      where: { classId_packId: { classId: room.id, packId } },
      update: {},
      create: { classId: room.id, packId },
    });
    return NextResponse.json({ ok: true, data: { published: packId } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" });
  }
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const classCode = (url.searchParams.get("class") ?? "").toUpperCase().trim();
    if (!classCode) return NextResponse.json({ ok: false, error: "NO_SOURCE" });
    const room = await db.classRoom.findUnique({ where: { code: classCode } });
    if (!room) return NextResponse.json({ ok: false, error: "NOT_FOUND" });
    const rows = await db.classPack.findMany({ where: { classId: room.id } });
    const seedIds: string[] = [];
    const customPacks: Pack[] = [];
    for (const row of rows) {
      if (packById(row.packId)) {
        seedIds.push(row.packId);
      } else {
        const custom = await db.pisaText.findUnique({ where: { id: row.packId } });
        if (custom) {
          try {
            customPacks.push(JSON.parse(custom.data) as Pack);
          } catch {
            /* skip broken */
          }
        }
      }
    }
    return NextResponse.json({ ok: true, data: { packs: seedIds, customPacks } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" });
  }
}
