import { z } from "zod";

// ============================================================
// OqyLab pack schema v2 — ONE contract shared verbatim by the
// server routes, the seed script, the QA validator and the client.
// Referential integrity is enforced by superRefine (adiadffrvvcv pattern).
// ============================================================

export const LANGS = ["kk", "ru", "en"] as const;
export type Lang = (typeof LANGS)[number];

// Bilingual content field: kk/ru required, en optional (added for WAICY 2026;
// pack EN strings are machine-translated and merged in src/data/packs/index.ts).
export const BI = z.object({
  kk: z.string().min(1),
  ru: z.string().min(1),
  en: z.string().optional(),
});
export type Bi = z.infer<typeof BI>;

// Safe accessor for a Bi field in any language: en falls back to ru, then kk.
// Use this everywhere a Bi field is rendered for a possibly-en Lang.
export function pickBi(bi: Bi | undefined, lang: Lang): string {
  if (!bi) return "";
  return bi[lang] ?? bi.ru ?? bi.kk;
}

// Three-way inline chooser for kk/ru/en UI strings written as ternaries.
// `en` is optional: when omitted, English falls back to the ru string.
export function tri(lang: Lang, kk: string, ru: string, en?: string): string {
  return lang === "kk" ? kk : lang === "ru" ? ru : en ?? ru;
}

export const SKILLS = ["locate", "interpret", "evaluate"] as const;
export type Skill = (typeof SKILLS)[number];

export const QUESTION_KINDS = [
  "choice",
  "evidence",
  "open",
  "numeric",
  "check",
] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export const TRAPS = [
  "word_match",
  "near_detail",
  "outside_knowledge",
  "overgeneralize",
  "opposite",
  "misread_table",
] as const;
export type Trap = (typeof TRAPS)[number];

export const OUTCOMES = [
  "full",
  "almost",
  "partial_guess",
  "evidence_only",
  "wrong",
] as const;
export type Outcome = (typeof OUTCOMES)[number];

// ---------- blocks ----------

const proseBlock = z.object({
  id: z.string().min(1),
  type: z.literal("prose"),
  title: BI.optional(),
  sentences: z
    .array(
      z.object({
        sid: z.string().min(1),
        text: BI,
      })
    )
    .min(1),
});

const tableBlock = z.object({
  id: z.string().min(1),
  type: z.literal("table"),
  title: BI,
  columns: z.array(z.object({ key: z.string().min(1), label: BI })).min(1),
  rows: z
    .array(
      z.object({
        rid: z.string().min(1),
        cells: z.array(z.object({ cid: z.string().min(1), text: BI })).min(1),
      })
    )
    .min(1),
});

const listBlock = z.object({
  id: z.string().min(1),
  type: z.literal("list"),
  title: BI,
  items: z.array(z.object({ iid: z.string().min(1), text: BI })).min(1),
});

const chartBlock = z.object({
  id: z.string().min(1),
  type: z.literal("chart"),
  title: BI,
  unit: BI.optional(),
  bars: z
    .array(
      z.object({
        bid: z.string().min(1),
        label: BI,
        value: z.number(),
      })
    )
    .min(2),
});

export const blockSchema = z.discriminatedUnion("type", [
  proseBlock,
  tableBlock,
  listBlock,
  chartBlock,
]);
export type Block = z.infer<typeof blockSchema>;

// ---------- questions ----------

const optionSchema = z.object({
  id: z.string().min(1),
  text: BI,
  trap: z.enum(TRAPS).optional(),
  why: BI.optional(), // shown when this distractor is picked
});

const reasonSchema = z.object({
  prompt: BI.optional(),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: BI,
        feedback: BI,
      })
    )
    .min(2),
  correct: z.string().min(1),
});

export const questionSchema = z.object({
  id: z.string().min(1),
  skill: z.enum(SKILLS),
  kind: z.enum(QUESTION_KINDS),
  level: z.number().int().min(1).max(6),
  prompt: BI,
  // choice / check
  options: z.array(optionSchema).min(2).optional(),
  correct: z.string().optional(),
  // check kind — the AI claim to verify
  aiClaim: BI.optional(),
  // evidence (all kinds can require it; exact-set match)
  acceptedEvidenceSets: z.array(z.array(z.string().min(1))).optional(),
  // reason step (choice kinds)
  reason: reasonSchema.optional(),
  // numeric kind
  numeric: z
    .object({
      value: z.number(),
      tolerance: z.number().min(0),
      unit: BI.optional(),
      commonWrong: z
        .array(z.object({ value: z.number(), feedback: BI }))
        .optional(),
    })
    .optional(),
  // open kind — offline rubric stems (AI coach is the online path)
  openRubric: z.object({ stems: BI, keywords: BI.optional() }).optional(),
  // exactly 3 hints, strategy → paragraph → evidence-highlight
  hints: z.tuple([BI, BI, BI]),
});
export type Question = z.infer<typeof questionSchema>;

// ---------- passport (visible AI transparency) ----------

export const passportSchema = z.object({
  round: z.string().min(1), // generation round id
  method: z.enum(["human", "ai+human", "ai", "seed"]),
  blindSolve: z.string().optional(), // "12/12" measured
  issues: z
    .object({
      critical: z.number().int().min(0),
      major: z.number().int().min(0),
      minor: z.number().int().min(0),
    })
    .optional(),
  proofread: z.enum(["deep", "native-pending", "auto"]),
  sources: z
    .array(
      z.object({
        label: z.string().optional(),
        url: z.string().optional(),
        accessedAt: z.string().optional(),
      })
    )
    .optional(),
  note: BI.optional(),
});
export type Passport = z.infer<typeof passportSchema>;

// ---------- pack ----------

export const packSchema = z.object({
  id: z.string().min(1),
  version: z.literal(2),
  title: BI,
  source: z
    .object({
      label: BI,
      url: z.string().optional(),
      accessedAt: z.string().optional(),
    })
    .optional(),
  passport: passportSchema.optional(),
  diagnostic: z.enum(["before", "after"]).optional(),
  rural: z.boolean().default(true), // rural-first framing
  blocks: z.array(blockSchema).min(1),
  questions: z.array(questionSchema).min(2),
});
export type Pack = z.infer<typeof packSchema>;

// ---------- referential integrity (superRefine) ----------

export function collectEvidenceUnits(pack: {
  blocks: Array<{
    type: string;
    sentences?: Array<{ sid: string }>;
    rows?: Array<{ rid: string; cells: Array<{ cid: string }> }>;
    items?: Array<{ iid: string }>;
    bars?: Array<{ bid: string }>;
  }>;
}): string[] {
  const units: string[] = [];
  for (const b of pack.blocks) {
    if (b.type === "prose") b.sentences?.forEach((s) => units.push(s.sid));
    if (b.type === "table")
      b.rows?.forEach((r) => {
        units.push(r.rid);
        r.cells.forEach((c) => units.push(c.cid));
      });
    if (b.type === "list") b.items?.forEach((i) => units.push(i.iid));
    if (b.type === "chart") b.bars?.forEach((g) => units.push(g.bid));
  }
  return units;
}

export const packWithRefs = packSchema.superRefine((pack, ctx) => {
  const unitIds = collectEvidenceUnits(pack);
  const unitSet = new Set(unitIds);

  // unique unit ids
  if (unitIds.length !== unitSet.size) {
    ctx.addIssue({
      code: "custom",
      message: `PACK_REF: duplicate evidence unit ids (${unitIds.length} vs ${unitSet.size})`,
    });
  }

  // unique block ids
  const blockIds = pack.blocks.map((b) => b.id);
  if (new Set(blockIds).size !== blockIds.length) {
    ctx.addIssue({ code: "custom", message: "PACK_REF: duplicate block ids" });
  }

  // unique question ids
  const qIds = pack.questions.map((q) => q.id);
  if (new Set(qIds).size !== qIds.length) {
    ctx.addIssue({ code: "custom", message: "PACK_REF: duplicate question ids" });
  }

  for (const q of pack.questions) {
    const prefix = `Q(${q.id})`;

    if (q.kind === "choice" || q.kind === "check") {
      if (!q.options || q.options.length < 2) {
        ctx.addIssue({
          code: "custom",
          message: `${prefix}: choice/check needs ≥2 options`,
        });
        continue;
      }
      const optIds = q.options.map((o) => o.id);
      if (new Set(optIds).size !== optIds.length) {
        ctx.addIssue({ code: "custom", message: `${prefix}: duplicate option ids` });
      }
      if (!q.correct || !optIds.includes(q.correct)) {
        ctx.addIssue({
          code: "custom",
          message: `${prefix}: correct id must be one of options`,
        });
      }
      // every distractor should carry a trap tag + why (bank v2 discipline)
      for (const o of q.options) {
        if (o.id !== q.correct && (!o.trap || !o.why)) {
          ctx.addIssue({
            code: "custom",
            message: `${prefix}: distractor ${o.id} needs trap tag + why`,
          });
        }
      }
    }

    if (q.kind === "check" && !q.aiClaim) {
      ctx.addIssue({ code: "custom", message: `${prefix}: check kind needs aiClaim` });
    }

    if (q.kind === "numeric" && !q.numeric) {
      ctx.addIssue({
        code: "custom",
        message: `${prefix}: numeric kind needs numeric{value,tolerance}`,
      });
    }

    if (q.acceptedEvidenceSets) {
      if (q.acceptedEvidenceSets.length < 1) {
        ctx.addIssue({ code: "custom", message: `${prefix}: acceptedEvidenceSets empty` });
      }
      for (const set of q.acceptedEvidenceSets) {
        if (set.length < 1) {
          ctx.addIssue({ code: "custom", message: `${prefix}: empty evidence set` });
        }
        for (const uid of set) {
          if (!unitSet.has(uid)) {
            ctx.addIssue({
              code: "custom",
              message: `${prefix}: evidence id "${uid}" not found in blocks`,
            });
          }
        }
      }
    } else if (q.kind === "evidence") {
      ctx.addIssue({
        code: "custom",
        message: `${prefix}: evidence kind requires acceptedEvidenceSets`,
      });
    }

    if (q.reason) {
      const rIds = q.reason.options.map((o) => o.id);
      if (new Set(rIds).size !== rIds.length) {
        ctx.addIssue({ code: "custom", message: `${prefix}: duplicate reason option ids` });
      }
      if (!rIds.includes(q.reason.correct)) {
        ctx.addIssue({
          code: "custom",
          message: `${prefix}: reason.correct must be one of reason options`,
        });
      }
    }

    if (q.hints.length !== 3) {
      ctx.addIssue({ code: "custom", message: `${prefix}: exactly 3 hints required` });
    }
  }
});

export type PackValidated = z.infer<typeof packWithRefs>;
