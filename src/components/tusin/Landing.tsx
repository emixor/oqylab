"use client";
// Landing — the manifesto, the three honest numbers, the six surfaces.

import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { SEED_PACKS } from "@/lib/tusin/content/bank";
import { runLeakTests } from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  FileText, Presentation, BookOpen, Users, Wrench, MessageSquare, Plane, Trophy, ArrowRight,
} from "lucide-react";

export function Landing() {
  const lang = useTusin((s) => s.lang);
  const setView = useTusin((s) => s.actions.setView);
  const d = t(lang);
  const leak = runLeakTests(SEED_PACKS);

  const surfaces = [
    { icon: FileText, title: d.surfacePaper, desc: d.surfacePaperDesc, view: "paper" as const },
    { icon: Presentation, title: d.surfaceHall, desc: d.surfaceHallDesc, view: "projector" as const },
    { icon: BookOpen, title: d.surfaceHome, desc: d.surfaceHomeDesc, view: "student" as const },
    { icon: Users, title: d.surfacePulse, desc: d.surfacePulseDesc, view: "teacher" as const },
    { icon: Wrench, title: d.surfaceStudio, desc: d.surfaceStudioDesc, view: "studio" as const },
    { icon: MessageSquare, title: d.surfaceSms, desc: d.surfaceSmsDesc, view: "sms" as const },
  ];

  return (
    <div className="space-y-10">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-xl border bg-card p-6 md:p-12">
        <div className="absolute top-4 right-4 md:top-6 md:right-6 flex flex-col items-end gap-2">
          <span className="stamp" aria-hidden>Órleu Hack 2026</span>
          <Badge variant="outline" className="bg-card border-seal/40 text-seal gap-1">
            <Plane className="h-3 w-3" aria-hidden /> {d.offlineBadge}
          </Badge>
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-4">{d.heroKicker}</p>
        <h1 className="font-display font-bold text-3xl md:text-5xl leading-tight max-w-3xl">
          {d.heroTitle}
          <br />
          <span className="text-seal">{d.heroTitle2}</span>
        </h1>
        <p className="mt-5 max-w-2xl text-muted-foreground text-balance">{d.heroSub}</p>

        {/* manifesto — the Iron Law as the first thing a child reads */}
        <blockquote className="mt-8 border-l-4 border-seal pl-5 py-1 max-w-2xl">
          <p className="font-display text-lg md:text-xl font-bold" lang="kk">Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.</p>
          <p className="mt-1 text-sm text-muted-foreground">{d.manifesto}</p>
        </blockquote>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => setView("student")} className="gap-2">
            <BookOpen className="h-4 w-4" /> {d.openStudent}
          </Button>
          <Button size="lg" variant="outline" onClick={() => setView("teacher")} className="gap-2">
            <Users className="h-4 w-4" /> {d.openTeacher}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setView("jury")} className="gap-2">
            <Trophy className="h-4 w-4" /> {d.openJury}
          </Button>
        </div>
      </section>

      {/* THE THREE HONEST NUMBERS (VERIFIED-BRIEF facts only) */}
      <section aria-label="PISA">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { num: "36%", label: d.statReading },
            { num: "44%", label: d.statMath },
            { num: "52%", label: d.statScience },
          ].map((s) => (
            <Card key={s.num} className="border-2">
              <CardContent className="p-5">
                <p className="font-display font-bold text-4xl md:text-5xl text-seal">{s.num}</p>
                <p className="mt-2 text-sm text-muted-foreground leading-snug">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground italic">{d.statTwoOfThree}.</p>
      </section>

      {/* SIX SURFACES */}
      <section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {surfaces.map((s) => (
            <button
              key={s.view}
              onClick={() => setView(s.view)}
              className="group text-left rounded-xl border bg-card p-5 hover:border-seal/60 hover:shadow-sm transition-all focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-start justify-between">
                <s.icon className="h-6 w-6 text-seal" aria-hidden />
                <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" aria-hidden />
              </div>
              <p className="mt-3 font-display font-bold text-lg">{s.title}</p>
              <p className="mt-1 text-sm text-muted-foreground leading-snug">{s.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="rounded-xl border bg-card p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-seal" aria-hidden />
            {d.leakTestTitle}: <strong>{leak.leaks.length === 0 ? `${leak.total} ✓` : `${leak.leaks.length} ✗`}</strong> <span className="text-muted-foreground">({d.leakTestOk})</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-seal" aria-hidden />
            {SEED_PACKS.length} × RU+KK · {SEED_PACKS.reduce((n, p) => n + p.tasks.length, 0)} {d.sheetTask.toLowerCase()}
          </span>
        </div>
        <Button variant="outline" onClick={() => setView("how")} className="gap-2 shrink-0">
          {d.navHow} <ArrowRight className="h-4 w-4" />
        </Button>
      </section>
    </div>
  );
}
