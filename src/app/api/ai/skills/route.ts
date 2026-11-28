import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createCustomSkill, listSkills, removeCustomSkill } from "@/lib/ai/skills";
import type { Lang } from "@/lib/oqylab/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// /api/ai/skills — the agent's skill gallery.
//   GET ?lang=kk|ru|en → builtins + custom skills
//   POST               → create a custom skill {title, description,
//                        systemPrompt, starters?}
//   DELETE ?slug=      → remove a custom skill (builtins protected)
// ============================================================

const createSchema = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().max(200).optional(),
  systemPrompt: z.string().trim().min(10).max(4000),
  starters: z.array(z.string().max(120)).max(6).optional(),
  icon: z.string().max(30).optional(),
});

export async function GET(req: NextRequest) {
  const langParam = new URL(req.url).searchParams.get("lang");
  const lang: Lang = langParam === "ru" || langParam === "en" ? langParam : "kk";
  try {
    const skills = await listSkills(lang);
    return NextResponse.json({ ok: true, data: { skills, lang } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  try {
    const res = await createCustomSkill(parsed.data);
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
    return NextResponse.json({ ok: true, data: { slug: res.slug } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const slug = new URL(req.url).searchParams.get("slug");
  if (!slug) return NextResponse.json({ ok: false, error: "NO_SLUG" }, { status: 400 });
  try {
    const removed = await removeCustomSkill(slug);
    if (!removed) return NextResponse.json({ ok: false, error: "NOT_REMOVABLE" }, { status: 400 });
    return NextResponse.json({ ok: true, data: { removed: slug } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}
