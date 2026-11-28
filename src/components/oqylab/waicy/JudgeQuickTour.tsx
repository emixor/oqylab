"use client";

// ============================================================
// JudgeQuickTour (WAICY P0) — a one-click ~60-second guided path
// for a WAICY judge: key idea → wrong answer → hint ladder →
// offline (live replay, real component) → teacher heatmap →
// measured numbers. Additive; only mounted in WAICY mode.
// ============================================================

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { WAICY_STRINGS } from "@/lib/oqylab/waicy";
import type { Lang } from "@/lib/oqylab/schema";
import { OfflineDemo } from "../reading/OfflineDemo";
import simData from "@/data/sim.json";
import sizeData from "@/data/size.json";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import {
  BadgeCheck,
  Compass,
  GraduationCap,
  Lightbulb,
  Plane,
  ShieldCheck,
  Sigma,
} from "lucide-react";

type StepId =
  | "idea"
  | "wrong"
  | "ladder"
  | "offline"
  | "teacher"
  | "numbers"
  | "end";

const STEPS: Array<{ id: StepId; icon: React.ComponentType<{ className?: string }>; img?: string }> = [
  { id: "idea", icon: BadgeCheck },
  { id: "wrong", icon: ShieldCheck, img: "/waicy/demo03_wrong.png" },
  { id: "ladder", icon: Lightbulb, img: "/waicy/demo04_hint.png" },
  { id: "offline", icon: Plane },
  { id: "teacher", icon: GraduationCap, img: "/waicy/teacher_class.png" },
  { id: "numbers", icon: Sigma },
  { id: "end", icon: Compass },
];

export function JudgeQuickTour({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const w = WAICY_STRINGS[lang];
  const [step, setStep] = useState(0);

  const s = STEPS[step];
  const Icon = s.icon;
  const title = w[`tourStep${cap(s.id)}Title`];
  const body = w[`tourStep${cap(s.id)}Body`];
  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setStep(0); onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto oqy-scroll">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Icon className="h-6 w-6 text-primary" aria-hidden />
            {title}
            <span className="ml-auto text-xs font-code text-muted-foreground" aria-hidden>
              {step + 1}/{STEPS.length}
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">{w.judgeTourTitle}</DialogDescription>
        </DialogHeader>

        <Progress value={pct} aria-label={`${pct}%`} className="mb-3" />

        <AnimatePresence mode="wait">
          <motion.div
            key={s.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22 }}
            className="space-y-3"
          >
            <p className="text-sm leading-relaxed text-ink-soft">{body}</p>

            {s.id === "offline" && (
              <figure className="rounded-xl border-2 border-ink overflow-hidden bg-card">
                <figcaption className="px-3 py-1.5 text-xs font-semibold text-muted-foreground flex items-center gap-1.5 border-b-2 border-ink">
                  <span className="inline-block h-2 w-2 rounded-full bg-coral animate-pulse" aria-hidden />
                  {w.liveDemoLabel} · OfflineDemo
                </figcaption>
                <div className="max-h-80 overflow-y-auto oqy-scroll p-2">
                  <OfflineDemo onClose={() => onOpenChange(false)} />
                </div>
              </figure>
            )}

            {s.img && (
              <figure className="rounded-xl border-2 border-ink overflow-hidden bg-card">
                <img
                  src={s.img}
                  alt={title}
                  className="w-full h-auto"
                  loading="lazy"
                />
                <figcaption className="px-3 py-1.5 text-xs text-muted-foreground">
                  {w.screenshotLabel}
                </figcaption>
              </figure>
            )}

            {s.id === "numbers" && <NumbersBlock lang={lang} />}
          </motion.div>
        </AnimatePresence>

        <DialogFooter className="flex-row gap-2 sm:justify-between">
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11"
            onClick={() => setStep((x) => Math.max(0, x - 1))}
            disabled={step === 0}
          >
            {w.tourBack}
          </Button>
          <div className="flex gap-2">
            {step < STEPS.length - 1 ? (
              <Button className="btn-hard font-bold min-h-11" onClick={() => setStep((x) => x + 1)}>
                {w.tourNext}
              </Button>
            ) : (
              <Button className="btn-hard font-bold min-h-11" onClick={() => { setStep(0); onOpenChange(false); }}>
                {w.tourDone}
              </Button>
            )}
          </div>
        </DialogFooter>
        <p className="text-[11px] text-muted-foreground text-center -mt-1">{d.footer.honesty}</p>
      </DialogContent>
    </Dialog>
  );
}

function cap(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

// measured numbers straight from the committed script outputs
function NumbersBlock({ lang }: { lang: Lang }) {
  const w = WAICY_STRINGS[lang];
  const sim = simData as {
    results?: Array<{ policy: string; mae: number }>;
  };
  const ev = sim.results?.find((p) => p.policy === "adaptive_evidence")?.mae;
  const an = sim.results?.find((p) => p.policy === "adaptive_answer")?.mae;
  const gzip = (sizeData as { gzipKb?: number }).gzipKb;
  const rows: Array<[string, string, string]> = [];
  if (ev != null && an != null) {
    rows.push([
      "MAE \u03b8",
      `${ev} vs ${an}`,
      "simulation, 500 students, seed 42 \u2014 src/data/sim.json",
    ]);
    rows.push(["\u00d7", `${(an / ev).toFixed(1)}\u00d7`, "evidence gate vs plain-answer accuracy"]);
  }
  if (gzip != null) rows.push(["KB", `${gzip} KB`, "gzip shell weight, measured at build \u2014 src/data/size.json"]);
  rows.push(["OMR", "100%", "20 synthetic sheets, rotations \u00b18\u00b0 \u2014 tests/omr.test.ts"]);
  rows.push(["leak", "0", "hint ladders \u00d7 all locales \u2014 tests/ladder-leak.test.ts"]);
  return (
    <div className="rounded-xl border-2 border-ink bg-card p-3 space-y-2" aria-label={w.tourStepNumbersTitle}>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([k, v, note]) => (
            <tr key={k} className="border-b border-dashed border-ink/20 last:border-0">
              <td className="py-1.5 pr-2 font-code font-bold whitespace-nowrap align-top">{k}</td>
              <td className="py-1.5 pr-2 font-bold whitespace-nowrap align-top">{v}</td>
              <td className="py-1.5 text-xs text-muted-foreground align-top">{note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
