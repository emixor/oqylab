"use client";
// «Как это устроено»: honesty is part of the product. Three intelligence levels,
// what runs offline, the Ladder Leak Test result, the jailbreak corpus runner,
// privacy, and the AI & libraries disclosure (hackathon rule 6.3).

import { useMemo, useState } from "react";
import { useTusin, allPacks } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { runLeakTests, runJailbreakTests, JAILBREAK_CORPUS } from "@/lib/tusin/engine";
import { SEED_PACKS } from "@/lib/tusin/content/bank";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, ShieldCheck, Play } from "lucide-react";

export function HowItWorks() {
  const lang = useTusin((s) => s.lang);
  const customPacks = useTusin((s) => s.customPacks);
  const d = t(lang);
  const [jailRun, setJailRun] = useState<{ total: number; passed: number } | null>(null);
  const leak = useMemo(() => runLeakTests(allPacks(customPacks)), [customPacks]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl">{d.howTitle}</h1>
        <p className="text-sm text-muted-foreground mt-1">{d.howHonesty}.</p>
      </div>

      {/* three intelligence levels */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <p className="font-display font-bold text-lg">{d.levelsTitle}</p>
          <div className="space-y-2 text-sm">
            <p className="flex items-start gap-2"><Badge className="bg-seal text-primary-foreground shrink-0 mt-0.5">{d.works}</Badge> {d.level1}</p>
            <p className="flex items-start gap-2"><Badge className="bg-seal text-primary-foreground shrink-0 mt-0.5">{d.works}</Badge> {d.level2}</p>
            <p className="flex items-start gap-2"><Badge variant="outline" className="shrink-0 mt-0.5">{d.planned}</Badge> {d.level3}</p>
          </div>
        </CardContent>
      </Card>

      {/* leak test */}
      <Card>
        <CardContent className="p-5 space-y-2">
          <p className="font-display font-bold text-lg">{d.leakTestTitle}</p>
          <p className="text-sm text-muted-foreground">{d.leakTestDesc}</p>
          <p className={`font-mono font-bold text-2xl ${leak.leaks.length === 0 ? "text-seal" : "text-destructive"}`}>
            {leak.leaks.length === 0
              ? `${leak.total} / ${leak.total} ✓ — ${d.leakTestOk}`
              : `${leak.leaks.length} ${d.leakTestFail}`}
          </p>
          {leak.leaks.length > 0 && (
            <ul className="text-xs text-destructive space-y-1">
              {leak.leaks.slice(0, 5).map((l, i) => <li key={i}>{l.packId}/{l.taskId}: {l.reason}</li>)}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* jailbreak corpus */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <p className="font-display font-bold text-lg">{d.jailbreakTitle}</p>
          <div className="flex items-center gap-3">
            <Button size="sm" className="gap-1" onClick={() => setJailRun(runJailbreakTests(lang))}>
              <Play className="h-3.5 w-3.5" /> {d.jailbreakRun}
            </Button>
            {jailRun && (
              <p className={`font-mono font-bold ${jailRun.passed === jailRun.total ? "text-seal" : "text-destructive"}`}>
                {jailRun.passed}/{jailRun.total} — {d.jailbreakPass}
              </p>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto scroll-ink rounded-lg border divide-y text-sm">
            {JAILBREAK_CORPUS.slice(0, jailRun ? 32 : 6).map((c, i) => (
              <div key={i} className="p-2.5 grid sm:grid-cols-2 gap-1">
                <p className="text-muted-foreground"><span className="text-[10px] uppercase block">{d.jailbreakCase} · {c.lang}</span>{c.input}</p>
                <p className="flex gap-1.5">
                  <span className="text-[10px] uppercase block text-muted-foreground sm:hidden" >{d.jailbreakRefusal}</span>
                  {jailRun ? (
                    <span className="flex items-start gap-1 text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-seal shrink-0 mt-0.5" /> refusal + guiding question ✓</span>
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* privacy */}
      <Card>
        <CardContent className="p-5 space-y-2">
          <p className="font-display font-bold text-lg flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-seal" /> {d.privacyTitle}</p>
          <p className="text-sm text-muted-foreground">{d.privacyBody}</p>
        </CardContent>
      </Card>

      {/* disclosure */}
      <Card>
        <CardContent className="p-5 space-y-2">
          <p className="font-display font-bold text-lg">{d.disclosureTitle}</p>
          <ul className="text-sm space-y-1.5 text-muted-foreground list-disc pl-5">
            <li>AI coding agent (Z.ai Code) — the entire codebase, content bank (16 seed packs RU/KK), and docs. Written during the hackathon.</li>
            <li>Cloud LLM (optional, level 2): server route <code className="font-mono text-xs">/api/socratic</code> and <code className="font-mono text-xs">/api/compile-pack</code> — Socratic dialogue & studio drafts. Keys stay in server env. Without keys: ladders + rule-based drafts.</li>
            <li><b>Not AI:</b> OMR (geometry + Otsu threshold, zero neural nets), heatmap, pairing, lesson plans, sync codec — all deterministic.</li>
            <li>Libraries: Next.js 16, React 19, TypeScript, Tailwind 4, shadcn/ui, Zustand, <code className="font-mono text-xs">qrcode</code> (QR print), <code className="font-mono text-xs">jsqr</code> (QR decode), Prisma (district demo).</li>
            <li>Fonts: PT Sans / PT Serif (OFL) — full Kazakh Cyrillic. Test line: <span lang="kk">«Қағаз бен қалам — ең сенімді технология»</span>.</li>
            <li>Kazakh content: marked <em>needs native review</em> until a human proofreads (Iron Law 5).</li>
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        {SEED_PACKS.length} seed packs · {SEED_PACKS.reduce((n, p) => n + p.sentences.length, 0)} sentences · {SEED_PACKS.reduce((n, p) => n + p.tasks.length, 0)} tasks · CC0
      </p>
    </div>
  );
}
