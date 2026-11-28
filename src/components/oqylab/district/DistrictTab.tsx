"use client";

// ============================================================
// DistrictTab — «Аудан» admin lane (B2G). Shares of students
// per school and skill — never children, fully anonymised
// (the privacy contract promised to the akimat):
//   1. demo schools with stacked share bars per skill,
//   2. the north-star panel (L2+ delta) + the student-weighted
//      district aggregate as one summary table,
//   3. Twin Classes — one city class + one village class, the
//      same packs for 4 weeks; we watch the GAP, not ranking,
//   4. the methodist desk queue — the human-in-the-loop print
//      gate (nothing reaches a printer before "принять").
// ============================================================

import { useEffect, useMemo, useRef } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { useOqyX } from "@/lib/oqylab/xstore";
import { t } from "@/lib/oqylab/i18n";
import { SKILL_KEYS } from "@/lib/oqylab/engine";
import { pickBi, type Bi, type Lang } from "@/lib/oqylab/schema";
import {
  DISTRICT_SCHOOLS,
  DISTRICT_STRINGS,
  TWIN_DEMO,
  districtAggregate,
  twinReport,
  type DistrictSchool,
  type SkillShares,
} from "@/lib/oqylab/district";
import { METHODIST_SEED, METHODIST_STRINGS } from "@/lib/oqylab/methodist";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  School,
  TrendingUp,
  Users,
} from "lucide-react";

// ---------- small building blocks ----------

/** Stacked share bar: coral (below L2) · amber (L2–4) · green (above L4). */
function ShareBar({ shares }: { shares: SkillShares }) {
  return (
    <div
      className="flex h-3 w-full overflow-hidden rounded-full border border-ink/30 bg-paper-deep"
      aria-hidden
    >
      <div className="h-full bg-coral" style={{ width: `${shares.belowL2}%` }} />
      <div className="h-full bg-marker-soft" style={{ width: `${shares.l2to4}%` }} />
      <div className="h-full bg-success" style={{ width: `${shares.above4}%` }} />
    </div>
  );
}

/** Legend dot + label chip used in the section legend and the table header. */
function LegendDot({ cls }: { cls: string }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full border border-ink/40 ${cls}`}
      aria-hidden
    />
  );
}

/** One anonymised school card: name, profile, n students + 3 share bars. */
function SchoolCard({ school, lang }: { school: DistrictSchool; lang: Lang }) {
  const d = t(lang);
  const D = DISTRICT_STRINGS[lang];
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm leading-snug font-bold">{school.name[lang]}</CardTitle>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-xs text-ink-faint">{school.profile[lang]}</p>
          <Badge variant="outline" className="border-2 border-ink font-code shrink-0">
            <Users className="h-3 w-3" aria-hidden /> {school.students} {D.students}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {SKILL_KEYS.map((k) => {
          const sh = school.skills[k];
          return (
            <div key={k} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold">{d.reading.skills[k]}</span>
                <span className="font-code text-xs whitespace-nowrap">
                  <span className="font-bold text-coral">{sh.belowL2}</span>
                  <span className="text-ink-faint"> · </span>
                  <span className="font-bold text-amber-ink">{sh.l2to4}</span>
                  <span className="text-ink-faint"> · </span>
                  <span className="font-bold text-success">{sh.above4}</span>
                </span>
              </div>
              <ShareBar shares={sh} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ---------- the tab ----------

export function DistrictTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const D = DISTRICT_STRINGS[lang];
  const M = METHODIST_STRINGS[lang];

  // extension store — the methodist desk queue (human-in-the-loop)
  const queue = useOqyX((s) => s.methodistQueue);
  const seedMethodist = useOqyX((s) => s.seedMethodist);
  const setMethodist = useOqyX((s) => s.setMethodist);

  // seed the demo queue ONCE on mount, only when empty (the ref
  // guard converges the effect: seed → queue grows → re-run is a
  // no-op; seedMethodist itself also dedupes by packId)
  const seededRef = useRef(false);
  useEffect(() => {
    if (seededRef.current) return;
    seededRef.current = true;
    if (queue.length === 0) {
      seedMethodist(
        METHODIST_SEED.map((e) => ({
          packId: e.packId,
          title: pickBi(e.title, lang),
          status: e.status,
          note: pickBi(e.note, lang),
        }))
      );
    }
  }, [queue.length, seedMethodist, lang]);

  // bilingual view of the queue: statuses live in the store, the
  // kk/ru titles come from the seed — a language switch re-renders
  // correctly without re-seeding
  const entries = useMemo(() => {
    const seedById = new Map(METHODIST_SEED.map((e) => [e.packId, e]));
    return queue.map((q) => {
      const s = seedById.get(q.packId);
      const title: Bi = s?.title ?? { kk: q.title, ru: q.title };
      const note: Bi = s?.note ?? { kk: q.note, ru: q.note };
      return { packId: q.packId, status: q.status, title, note, method: s?.method ?? "ai" };
    });
  }, [queue]);

  // student-weighted district aggregate (the 846-student school
  // must dominate a naive 3-way average) + the 4-week twin report
  const aggregate = useMemo(() => districtAggregate(DISTRICT_SCHOOLS), []);
  const twin = useMemo(() => twinReport(TWIN_DEMO), []);

  const schoolName = (id: string): string =>
    DISTRICT_SCHOOLS.find((s) => s.id === id)?.name[lang] ?? id;

  return (
    <div className="space-y-4 pb-4">
      {/* header */}
      <div>
        <h1 className="font-bold text-xl md:text-2xl flex items-center gap-2">
          <School className="h-6 w-6" aria-hidden />
          {D.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{D.subtitle}</p>
        <Badge
          variant="outline"
          className="border-2 border-amber-ink bg-marker-soft/40 text-ink font-semibold mt-2"
        >
          {d.common.demo} · {D.demo}
        </Badge>
      </div>

      {/* schools — legend + share bars */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
            <LegendDot cls="bg-coral" /> {D.belowL2}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
            <LegendDot cls="bg-marker-soft" /> {D.l2to4}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
            <LegendDot cls="bg-success" /> {D.above4}
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {DISTRICT_SCHOOLS.map((school) => (
            <SchoolCard key={school.id} school={school} lang={lang} />
          ))}
        </div>
      </section>

      {/* north-star: per-school L2+ delta + district aggregate table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4" aria-hidden />
            {D.northStar}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DISTRICT_SCHOOLS.map((s) => (
              <div
                key={s.id}
                className="btn-hard rounded-lg border-2 border-ink bg-paper-deep/50 px-3 py-2.5 space-y-1"
              >
                <p className="font-code font-bold text-2xl text-success leading-none">
                  +{s.northStarDelta}
                </p>
                <p className="text-xs text-ink-soft leading-tight">{s.name[lang]}</p>
              </div>
            ))}
          </div>
          <Separator />
          <Table className="border-2 border-ink">
            <TableHeader>
              <TableRow className="bg-paper-deep/60">
                <TableHead className="text-ink font-bold" aria-label={D.northStar} />
                <TableHead className="text-ink font-bold">
                  <LegendDot cls="bg-coral" /> {D.belowL2}
                </TableHead>
                <TableHead className="text-ink font-bold">
                  <LegendDot cls="bg-marker-soft" /> {D.l2to4}
                </TableHead>
                <TableHead className="text-ink font-bold">
                  <LegendDot cls="bg-success" /> {D.above4}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SKILL_KEYS.map((k) => (
                <TableRow key={k}>
                  <TableCell className="text-sm font-bold">{d.reading.skills[k]}</TableCell>
                  <TableCell className="font-code font-bold text-coral">
                    {aggregate[k].belowL2}
                  </TableCell>
                  <TableCell className="font-code font-bold text-amber-ink">
                    {aggregate[k].l2to4}
                  </TableCell>
                  <TableCell className="font-code font-bold text-success">
                    {aggregate[k].above4}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* twin classes — city vs village, same packs, 4 weeks */}
      <section className="space-y-3">
        <h2 className="font-bold text-lg flex items-center gap-2 flex-wrap">
          <Copy className="h-5 w-5" aria-hidden />
          {D.twin}
          <Badge variant="outline" className="border-2 border-ink font-code">
            {D.weeks}
          </Badge>
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {([twin.city, twin.village] as const).map((side) => (
            <Card key={side.schoolId}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold leading-snug flex items-start justify-between gap-2">
                  <span className="leading-snug">{schoolName(side.schoolId)}</span>
                  <Badge variant="outline" className="border-2 border-ink font-code shrink-0">
                    n = {side.n}
                  </Badge>
                </CardTitle>
                <p className="text-xs text-ink-faint font-code">
                  {D.entry} → {D.exit}
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {SKILL_KEYS.map((k) => (
                  <div key={k} className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{d.reading.skills[k]}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-code text-sm text-ink-soft">
                        {side.entry[k]} → <span className="font-bold text-ink">{side.exit[k]}</span>
                      </span>
                      <Badge className="border border-success/60 bg-success/15 text-success font-code font-bold">
                        +{side.delta[k]}
                      </Badge>
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="rounded-lg border-2 border-ink bg-paper-deep/50 p-3 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{D.gapClosed}</p>
          {SKILL_KEYS.map((k) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">{d.reading.skills[k]}</span>
              <span
                className={`font-code font-bold ${
                  twin.gapClosed[k] > 0 ? "text-success" : "text-ink-faint"
                }`}
              >
                {twin.gapClosed[k] > 0 ? `+${twin.gapClosed[k]}` : "0"}
              </span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-paper-deep/70 px-3 py-2">
          <p className="hand-note text-base">{twin.caution[lang]}</p>
        </div>
      </section>

      {/* methodist desk — the human-in-the-loop print gate */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 flex-wrap">
            <ClipboardCheck className="h-4 w-4" aria-hidden />
            {M.title}
            <Badge variant="outline" className="border-2 border-ink font-code">
              {M.queue}: {queue.length}
            </Badge>
          </CardTitle>
          <CardDescription>{M.subtitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {entries.length === 0 && <p className="text-sm text-ink-faint">{M.empty}</p>}
          {entries.map((e) => (
            <div
              key={e.packId}
              className="btn-hard rounded-lg border-2 border-ink bg-card p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <p className="font-semibold text-sm leading-snug">{e.title[lang]}</p>
                <span className="flex gap-1.5 shrink-0">
                  <Badge variant="outline" className="border-2 border-ink font-code font-semibold">
                    <Bot className="h-3 w-3" aria-hidden /> ИИ
                  </Badge>
                  {e.status === "approved" ? (
                    <Badge className="border-2 border-success bg-success text-white font-semibold">
                      <CheckCircle2 className="h-3 w-3" aria-hidden /> {M.approved}
                    </Badge>
                  ) : (
                    <Badge className="border-2 border-amber-ink bg-marker-soft text-ink font-semibold">
                      {M.pending}
                    </Badge>
                  )}
                </span>
              </div>
              <p className="text-xs text-ink-faint">{e.note[lang]}</p>
              {e.status === "pending" && (
                <Button
                  className="btn-hard bg-success text-white font-bold min-h-11"
                  onClick={() => setMethodist(e.packId, "approved")}
                  aria-label={M.approved}
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden />
                  {M.approved}
                </Button>
              )}
            </div>
          ))}
          <div className="rounded-lg border-2 border-dashed border-ink/40 bg-paper-deep/50 px-3 py-2">
            <p className="text-sm font-semibold text-ink">{M.rule}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
