"use client";
// Jury Mode («Режим жюри»): the stage-proof demo. One click creates the DEMO-badged
// class with realistic error profiles; "as if photographed" runs the loop in 2 seconds;
// the Contrast Theatre shows why a shortcut AI loses; reset restores a clean state.

import { useState } from "react";
import { useTusin, allPacks } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { generatePseudonyms, generateDemoAttempts, uid } from "@/lib/tusin/engine";
import { packsForLang } from "@/lib/tusin/content/bank";
import type { ContentLang } from "@/lib/tusin/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Trophy, Users, Printer, Zap, RotateCcw, Theater, ArrowRight } from "lucide-react";

export function JuryMode() {
  const lang = useTusin((s) => s.lang);
  const classes = useTusin((s) => s.classes);
  const classAttempts = useTusin((s) => s.classAttempts);
  const customPacks = useTusin((s) => s.customPacks);
  const hardReset = useTusin((s) => s.actions.hardReset);
  const createClass = useTusin((s) => s.actions.createClass);
  const replaceClassAttempts = useTusin((s) => s.actions.replaceClassAttempts);
  const setView = useTusin((s) => s.actions.setView);
  const d = t(lang);
  const { toast } = useToast();
  const [theatre, setTheatre] = useState<"idle" | "left" | "right" | "both">("idle");

  const juryClass = classes.find((c) => c.isDemo);
  const attempts = juryClass ? classAttempts[juryClass.id] ?? [] : [];
  const packs = allPacks(customPacks);
  const langPacks = packsForLang((lang === "kk" ? "kk" : "ru") as ContentLang);

  function createJuryClass() {
    const id = createClass("Жюри QCS", (lang === "kk" ? "kk" : "ru") as ContentLang, "Astana", generatePseudonyms(32), true);
    const cls = { id, name: "Жюри QCS", lang: (lang === "kk" ? "kk" : "ru") as ContentLang, region: "Astana", pseudonyms: generatePseudonyms(32), isDemo: true, createdAt: Date.now() };
    const demo = generateDemoAttempts(cls, packs);
    demo.forEach((a) => replaceClassAttempts(id, [a].concat(classAttempts[id] ?? [])));
    void demo;
    toast({ title: d.juryCreate, description: `${d.demoBadge} · 32 × ${d.students}` });
  }

  function asIfPhotographed() {
    if (!juryClass) return;
    const demo = generateDemoAttempts(juryClass, packs);
    replaceClassAttempts(juryClass.id, demo);
    toast({ title: d.heatmap, description: `find 5/5 · evaluate 2/5 · ${d.demoBadge}` });
    setView("teacher");
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-display font-bold text-2xl flex items-center justify-center gap-2"><Trophy className="h-6 w-6 text-seal" /> {d.juryTitle}</h1>
        <p className="text-sm text-muted-foreground">{d.demoBadge} · {lang === "kk" ? "сахнаға дайын жол: нөл қағаз, нөл жарық" : "путь для сцены: ноль бумаги, ноль света"}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button size="lg" variant={juryClass ? "outline" : "default"} className="h-20 gap-2" onClick={createJuryClass}>
          <Users className="h-5 w-5" /> {d.juryCreate}
        </Button>
        <Button size="lg" className="h-20 gap-2" disabled={!juryClass || attempts.length > 0} onClick={asIfPhotographed}>
          <Zap className="h-5 w-5" /> {d.juryAsIf}
        </Button>
        <Button size="lg" variant="outline" className="h-20 gap-2" onClick={() => setView("paper")}>
          <Printer className="h-5 w-5" /> {d.jurySheet}
        </Button>
        <Button size="lg" variant="outline" className="h-20 gap-2" onClick={() => setTheatre((x) => (x === "idle" ? "both" : "idle"))}>
          <Theater className="h-5 w-5" /> {d.juryContrast}
        </Button>
      </div>

      {attempts.length > 0 && (
        <Card className="border-seal/40 bg-accent/30">
          <CardContent className="p-4 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm">{d.juryLine}</p>
            <Button size="sm" onClick={() => setView("teacher")} className="gap-1">{d.heatmap} <ArrowRight className="h-4 w-4" /></Button>
          </CardContent>
        </Card>
      )}

      {/* CONTRAST THEATRE */}
      {(theatre === "both" || theatre === "left" || theatre === "right") && (
        <Card className="border-2">
          <CardContent className="p-5 space-y-4">
            <p className="font-display font-bold text-lg">{d.contrastTitle}</p>
            <div className="grid md:grid-cols-2 gap-4">
              {/* LEFT: the shortcut AI (deterministic simulation, clearly labelled) */}
              <div className="rounded-xl border border-dashed border-destructive/50 p-4 space-y-3">
                <Badge variant="outline" className="text-destructive border-destructive/50">{d.contrastLeft}</Badge>
                <Button variant="outline" size="sm" className="w-full" onClick={() => setTheatre("left")}>
                  {d.contrastLeftBtn}
                </Button>
                {theatre === "left" && (
                  <div className="space-y-2 text-sm rung-in">
                    <p className="text-xs text-muted-foreground">typing… 0.9 s</p>
                    <p className="rounded bg-muted p-2.5">
                      «Вот краткое содержание объявления: вода отключена 10–14 июня по Туран, 39… Ответ на вопрос: <strong>Б</strong>.»
                    </p>
                    <p className="text-destructive font-semibold">{d.contrastLeftResult}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.contrastCheck}: {lang === "kk" ? "«Қалай білдің?» — бала айта алмайды." : "«Откуда ты это знаешь?» — ребёнок ответить не может."}
                    </p>
                  </div>
                )}
              </div>
              {/* RIGHT: TÜSIN */}
              <div className="rounded-xl border-2 border-seal/40 p-4 space-y-3">
                <Badge className="bg-seal text-primary-foreground">{d.contrastRight}</Badge>
                <Button size="sm" className="w-full" onClick={() => setTheatre("right")}>
                  {d.contrastRightBtn}
                </Button>
                {theatre === "right" && (
                  <div className="space-y-2 text-sm rung-in">
                    <p className="rounded bg-accent p-2.5">
                      {lang === "kk"
                        ? "«Мәтінді өзің оқы. Сұрақ маусым туралы ма, әлде сағат туралы ма? Қай сөйлемде екеуі де бар?»"
                        : "«Прочитай сам. Вопрос про дату или про часы? В каком предложении есть и то и другое?»"}
                    </p>
                    <p className="text-seal font-semibold">{d.contrastRightResult}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.contrastCheck}: {lang === "kk" ? "«Сөйлем 6» — бала дәлелді өзі тапты." : "«Предложение 6» — ребёнок нашёл доказательство сам."}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "kk" ? "Бірінші экран — детерминирленген симуляция, нақты бәсекелеске қоңырау емес." : "Левый экран — детерминированная симуляция, не живой вызов конкуренту."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* challenge card + reset */}
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <Badge variant="outline" className="border-seal/40 text-seal">{d.juryChallenge}</Badge>
        <Button
          variant="ghost" size="sm" className="gap-1 text-muted-foreground"
          onClick={() => { hardReset(); toast({ description: d.juryReset }); }}
        >
          <RotateCcw className="h-4 w-4" /> {d.juryReset}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        {langPacks.length} × {lang === "kk" ? "қазақша" : "русский"} {d.seedBadge} · {packs.length} total · {uid("") && ""}
      </p>
    </div>
  );
}
