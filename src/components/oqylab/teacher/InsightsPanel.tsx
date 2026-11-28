"use client";

// ============================================================
// InsightsPanel (W6) — weekly insights with the honesty rule:
// a RULE-BASED conclusion ALWAYS renders (threshold rules with
// «мало данных» guard), AI adds 3 tips from AGGREGATES ONLY —
// no names, no codes, no answers of children ever leave.
// ============================================================

import { useMemo, useState } from "react";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang, type Skill } from "@/lib/oqylab/schema";
import { SKILL_KEYS, skillAggregates, type AttemptLite } from "@/lib/oqylab/engine";
import type { Learner } from "./TeacherTab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, Sparkles } from "lucide-react";

export function InsightsPanel({
  lang,
  learners,
  allAttempts,
}: {
  lang: Lang;
  learners: Learner[];
  allAttempts: AttemptLite[];
}) {
  const d = t(lang);
  const [aiTips, setAiTips] = useState<string[] | null>(null);
  const [aiState, setAiState] = useState<"idle" | "loading" | "off">("idle");

  const aggregates = useMemo(() => {
    const skills = skillAggregates(allAttempts).map((a) => ({
      skill: a.skill,
      n: a.n,
      pct: Math.round(a.avg * 100),
      guessedPct: a.guessedPct,
    }));
    const confidentlyWrong = allAttempts.filter(
      (a) => a.confidence === 3 && (a.score ?? 0) === 0
    ).length;
    return {
      skills,
      students: learners.length,
      answers: allAttempts.length,
      confidentlyWrong,
    };
  }, [allAttempts, learners]);

  // rule-based conclusion — always renders, honest about data volume
  const ruleConclusion = useMemo(() => {
    const parts: string[] = [];
    const withData = aggregates.skills.filter((s) => s.n >= 3);
    const little = aggregates.skills.filter((s) => s.n < 3);
    if (little.length === 3) {
      return tri(
        lang,
        `Деректер аз: әр дағдыға ≥3 жауап керек (қазір ${aggregates.answers}).`,
        `Мало данных: нужно ≥3 ответа на навык (сейчас ${aggregates.answers}).`,
        `Not enough data: need ≥3 answers per skill (currently ${aggregates.answers}).`
      );
    }
    for (const s of withData) {
      if (s.pct < 50) {
        parts.push(
          tri(
            lang,
            `«${d.reading.skills[s.skill as Skill]}» әлсіз (${s.pct}%) — ертеңгі топқа қосу керек.`,
            `«${d.reading.skills[s.skill as Skill]}» слабый навык (${s.pct}%) — в группу на завтра.`,
            `«${d.reading.skills[s.skill as Skill]}» is weak (${s.pct}%) — add to tomorrow's group.`
          )
        );
      }
      if (s.guessedPct >= 30) {
        parts.push(
          tri(
            lang,
            `${s.guessedPct}% жауап дәлелсіз дұрыс — дәлел механикасын күшейту.`,
            `${s.guessedPct}% верных ответов без доказательства — усилить работу с доказательством.`,
            `${s.guessedPct}% correct answers without evidence — strengthen evidence practice.`
          )
        );
      }
    }
    if (aggregates.confidentlyWrong > 0) {
      parts.push(
        tri(
          lang,
          `${aggregates.confidentlyWrong} сенімді қателік — «сенімді × қате» тізімін қара.`,
          `${aggregates.confidentlyWrong} уверенных заблуждений — см. список «уверен × неверно».`,
          `${aggregates.confidentlyWrong} confident misconceptions — see the «confident × wrong» list.`
        )
      );
    }
    if (parts.length === 0) {
      parts.push(
        tri(
          lang,
          "Дағдылар орташа деңгейде — қарқынды жаттығуды жалғастырыңыз.",
          "Навыки на среднем уровне — продолжайте регулярную практику.",
          "Skills are at an average level — keep up regular practice."
        )
      );
    }
    return parts.join(" ");
  }, [aggregates, d, lang]);

  const runAi = async () => {
    setAiState("loading");
    try {
      const res = await fetch("/api/oqylab/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          // AGGREGATES ONLY — no names, no codes, no answers
          skills: aggregates.skills.map((s) => ({ n: s.n, pct: s.pct, guessedPct: s.guessedPct })),
          students: aggregates.students,
          answers: aggregates.answers,
        }),
      });
      const json = await res.json();
      if (json.ok && json.data?.tips?.length) {
        setAiTips(json.data.tips);
        setAiState("idle");
      } else {
        setAiState("off");
      }
    } catch {
      setAiState("off");
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="h-4 w-4" aria-hidden /> {d.teacher.insights}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg bg-paper-deep/60 p-3 border-l-4 border-secondary">
          <p className="text-xs font-bold uppercase text-ink-soft mb-1">{d.teacher.insightsRule}</p>
          <p className="text-sm">{ruleConclusion}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            className="btn-hard bg-secondary text-secondary-foreground font-semibold min-h-11"
            onClick={runAi}
            disabled={aiState === "loading" || aggregates.answers < 3}
          >
            <Sparkles className="h-4 w-4 mr-1.5" aria-hidden />
            {d.teacher.insightsAi}
          </Button>
          {aggregates.answers < 3 && (
            <span className="text-xs text-muted-foreground">{d.teacher.littleData}</span>
          )}
          <Badge variant="outline" className="border-2 text-[10px]">
            {tri(lang, "тек агрегаттар — есімдер жіберілмейді", "только агрегаты — имена не отправляются", "aggregates only — names are never sent")}
          </Badge>
        </div>
        {aiState === "loading" && (
          <p className="text-sm text-muted-foreground animate-pulse">{d.common.loading}</p>
        )}
        {aiState === "off" && (
          <p className="text-sm text-muted-foreground">
            {tri(lang, "ИИ қолжетімді емес — ережелік қорытынды жоғарыда.", "ИИ недоступен — выше вывод по правилам.", "AI unavailable — the rule-based conclusion is above.")}
          </p>
        )}
        {aiTips && (
          <ol className="space-y-1.5 list-decimal pl-5">
            {aiTips.map((tip, i) => (
              <li key={i} className="text-sm bg-card border-2 border-border rounded-md px-3 py-2">
                {tip}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
