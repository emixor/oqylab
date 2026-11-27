"use client";

// ============================================================
// PairsPanel — KomekPeer («Көмек-жұп») on the demo class:
//   per-skill θ is derived from demo attempts (avg effScore
//   0..1 → ×6, 0.5 floor), then the deterministic pairing
//   engine matches a strong partner with a weak one per skill.
//   Each pair row expands into the 5-minute pair card — ladder
//   questions for the STRONGER partner (ask, never tell).
//   The odd one out works with the teacher. Printable (the
//   pairs list gets its own page; controls are no-print).
// ============================================================

import { useMemo, useState } from "react";
import type { Lang, Skill } from "@/lib/oqylab/schema";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { SKILL_KEYS, skillAggregates } from "@/lib/oqylab/engine";
import { generateDemoClass } from "@/lib/oqylab/demo";
import {
  makePairs,
  pairScenario,
  PAIR_STRINGS,
  type PairStudent,
  type Pairing,
} from "@/lib/oqylab/pairs";
import { PAIRS_UI_STRINGS } from "@/lib/oqylab/teacherx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Flame,
  Printer,
  UserCheck,
  Users,
} from "lucide-react";

/** Static skill chip colors (dynamic class names don't compile in Tailwind). */
const SKILL_CHIP: Record<Skill, string> = {
  locate: "border-2 border-skill-locate text-skill-locate",
  interpret: "border-2 border-skill-interpret text-skill-interpret",
  evaluate: "border-2 border-skill-evaluate text-skill-evaluate",
};

export function PairsPanel() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const s = PAIRS_UI_STRINGS[lang];
  const p2 = PAIR_STRINGS[lang];

  // demo class → θ-like profile per student (avg effScore ×6, 0.5 floor)
  const students = useMemo<PairStudent[]>(() => {
    return generateDemoClass(2026).map((learner) => {
      const theta: Record<Skill, number> = { locate: 0, interpret: 0, evaluate: 0 };
      for (const agg of skillAggregates(learner.attempts)) {
        theta[agg.skill] = Math.max(0.5, Math.round(agg.avg * 6 * 10) / 10);
      }
      return { id: learner.id, name: learner.name, theta };
    });
  }, []);

  const byId = useMemo(() => new Map(students.map((x) => [x.id, x])), [students]);

  const [pairs, setPairs] = useState<{ pairs: Pairing[]; leftover: string[] } | null>(null);
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());

  const formPairs = () => setPairs(makePairs(students));

  const togglePair = (i: number, next: boolean) => {
    setOpen((prev) => {
      const nx = new Set(prev);
      if (next) nx.add(i);
      else nx.delete(i);
      return nx;
    });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2 flex-wrap">
          <Users className="h-4 w-4 text-primary" aria-hidden />
          {s.title}
          <Badge variant="outline" className="border-2 text-ink-soft font-normal">
            <Flame className="h-3 w-3" aria-hidden /> {s.from} · {d.common.demo}
          </Badge>
        </CardTitle>
        <p className="text-xs text-muted-foreground">{s.subtitle}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* controls */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button
            size="sm"
            className="btn-hard bg-primary text-primary-foreground font-semibold min-h-11"
            onClick={formPairs}
          >
            <UserCheck className="h-4 w-4 mr-1.5" aria-hidden /> {s.form}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="btn-hard bg-card min-h-11"
            onClick={() => window.print()}
            disabled={!pairs}
          >
            <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {s.print}
          </Button>
          {pairs && (
            <Badge variant="outline" className="border-2 font-code">
              {pairs.pairs.length} × {s.pairOf}
            </Badge>
          )}
        </div>

        {!pairs && (
          <p className="text-sm text-muted-foreground">
            {students.length === 0 ? s.empty : s.hint}
          </p>
        )}

        {pairs && (
          <div className="space-y-3 print-page">
            {pairs.pairs.map((pair, i) => {
              const a = byId.get(pair.a);
              const b = byId.get(pair.b);
              if (!a || !b) return null;
              return (
                <div key={`${pair.a}-${pair.b}`} className="rounded-lg border-2 border-border p-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="border-2 font-code">
                      {s.pairOf} {i + 1}
                    </Badge>
                    <span className="font-bold text-success border-2 border-success/50 rounded-md px-1.5 py-0.5">
                      {a.name}
                    </span>
                    <span className="text-ink-faint font-bold" aria-hidden>
                      +
                    </span>
                    <span className="font-semibold text-ink">{b.name}</span>
                    <Badge
                      variant="outline"
                      className={`ml-auto font-semibold ${SKILL_CHIP[pair.skill]}`}
                    >
                      {s.skill}: {d.reading.skills[pair.skill]}
                    </Badge>
                  </div>
                  <p className="font-code text-[10px] text-ink-faint mt-1.5">
                    θ {d.reading.skills[pair.skill]}: {a.name} {a.theta[pair.skill].toFixed(1)} ·{" "}
                    {b.name} {b.theta[pair.skill].toFixed(1)}
                  </p>
                  <Collapsible open={open.has(i)} onOpenChange={(next) => togglePair(i, next)}>
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11 mt-1 px-2 text-xs font-semibold text-ink-soft"
                      >
                        {open.has(i) ? (
                          <ChevronDown className="h-3.5 w-3.5 mr-1" aria-hidden />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 mr-1" aria-hidden />
                        )}
                        {s.card} · {p2.scenarioTitle}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="rounded-lg bg-paper-deep p-3 mt-1 space-y-1.5">
                        <p className="text-sm">{pairScenario(lang, pair.skill)}</p>
                        <p className="text-xs font-semibold text-ink-soft flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" aria-hidden />
                          {p2.minutes5} · {p2.ask} · {p2.neverTell}
                        </p>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              );
            })}

            {pairs.pairs.length === 0 && pairs.leftover.length === 0 && (
              <p className="text-sm text-muted-foreground">{s.empty}</p>
            )}

            {pairs.leftover.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-ink-soft uppercase">
                  {s.leftover}:
                </span>
                {pairs.leftover.map((id) => (
                  <Badge
                    key={id}
                    variant="outline"
                    className="border-2 text-ink-faint font-normal"
                  >
                    {byId.get(id)?.name ?? id}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {/* skill color legend */}
        <Separator className="no-print" />
        <div className="flex flex-wrap items-center gap-2 no-print">
          <span className="text-xs font-bold text-ink-soft uppercase">{s.skill}:</span>
          {SKILL_KEYS.map((k) => (
            <Badge key={k} variant="outline" className={`font-normal ${SKILL_CHIP[k]}`}>
              {d.reading.skills[k]}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
