"use client";
// Teacher «Пульс»: class heatmap (3-shade ink cells), trap autopsy, at-risk list,
// peer pairs «Көмек», auto 15-minute lesson plan, parent cards, diagnostics, CSV.
// The teacher is the buyer — we sell TIME, not homework.

import { useMemo, useState } from "react";
import { useTusin, allPacks } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import type { Attempt, ClassInfo, ContentLang, SkillId } from "@/lib/tusin/types";
import { SKILL_IDS, SKILL_LABELS, TRAP_NAMES } from "@/lib/tusin/types";
import {
  classHeatmap, skillScore, trapReport, atRiskStudents, buildPairs, buildLessonPlan,
  parentReport, attemptsToCsv, syncPacketSize, generatePseudonyms, uid, generateDemoAttempts,
} from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, Printer, Copy, FileDown, HeartHandshake, AlertTriangle, ClipboardList, MessageSquare } from "lucide-react";

function HeatCell({ v }: { v: number | null }) {
  if (v === null) return <span className="inline-block w-9 h-7 rounded border border-dashed border-border/70" aria-label="—" />;
  const level = v >= 1.5 ? 2 : v >= 0.75 ? 1 : 0;
  const cls = level === 2 ? "bg-seal text-primary-foreground" : level === 1 ? "bg-seal/45 text-ink" : "bg-seal/10 text-ink-faint";
  const mark = level === 2 ? "2" : level === 1 ? "1" : "0";
  return (
    <span className={`inline-grid place-items-center w-9 h-7 rounded font-bold text-xs ${cls}`} role="cell" aria-label={`${mark} of 2`}>
      {mark}
    </span>
  );
}

export function TeacherPulse() {
  const lang = useTusin((s) => s.lang);
  const classes = useTusin((s) => s.classes);
  const activeClassId = useTusin((s) => s.activeClassId);
  const classAttempts = useTusin((s) => s.classAttempts);
  const customPacks = useTusin((s) => s.customPacks);
  const { createClass, setActiveClass, setView, pushClassAttempt } = useTusin((s) => s.actions);
  const d = t(lang);
  const { toast } = useToast();
  const [newName, setNewName] = useState("");
  const [newCount, setNewCount] = useState("12");
  const [pairSeed, setPairSeed] = useState(1);

  const cls = classes.find((c) => c.id === activeClassId) ?? null;
  const attempts = useMemo<Attempt[]>(() => (cls ? classAttempts[cls.id] ?? [] : []), [cls, classAttempts]);
  const packs = allPacks(customPacks);

  const hm = useMemo(() => classHeatmap(attempts), [attempts]);
  const traps = useMemo(() => trapReport(attempts), [attempts]);
  const risk = useMemo(() => atRiskStudents(attempts), [attempts]);
  const pairs = useMemo(() => buildPairs(attempts, pairSeed), [attempts, pairSeed]);
  const plan = useMemo(() => (cls ? buildLessonPlan(cls, attempts, packs, cls.lang) : null), [cls, attempts, packs]);
  const totalTraps = traps.reduce((n, x) => n + x.hits, 0);

  if (!cls) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="font-display font-bold text-2xl flex items-center justify-center gap-2"><Users className="h-6 w-6 text-seal" /> {d.navTeacher} · «Пульс»</h1>
        </div>
        {classes.length > 0 && (
          <div className="space-y-2">
            {classes.map((c) => (
              <button key={c.id} onClick={() => setActiveClass(c.id)}
                className="w-full flex items-center justify-between rounded-xl border bg-card p-4 hover:border-seal/60 transition-colors text-left">
                <div>
                  <p className="font-display font-bold">{c.name} {c.isDemo && <Badge className="ml-1 bg-seal text-primary-foreground">{d.demoBadge}</Badge>}</p>
                  <p className="text-xs text-muted-foreground">{c.pseudonyms.length} {d.students} · {c.lang === "kk" ? "қазақша" : "русский"} · {c.region}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>{(classAttempts[c.id] ?? []).length} × {d.heatmap.toLowerCase()}</p>
                </div>
              </button>
            ))}
          </div>
        )}
        <Card>
          <CardContent className="p-5 space-y-3">
            <p className="font-semibold flex items-center gap-2"><Plus className="h-4 w-4" /> {d.createClass}</p>
            <div className="flex flex-wrap gap-2">
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={d.className} className="flex-1 min-w-40" />
              <Select value={newCount} onValueChange={setNewCount}>
                <SelectTrigger className="w-24" aria-label={d.students}><SelectValue /></SelectTrigger>
                <SelectContent>{["8", "12", "24", "32"].map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
              </Select>
              <Button onClick={() => {
                if (!newName.trim()) return;
                const n = parseInt(newCount, 10) || 12;
                const id = uid("cls");
                const c: ClassInfo = {
                  id, name: newName.trim(), lang: (lang === "kk" ? "kk" : "ru") as ContentLang,
                  region: "Astana", pseudonyms: generatePseudonyms(n), createdAt: Date.now(),
                };
                createClass(c.name, c.lang, c.region, c.pseudonyms);
                setNewName("");
              }}>{d.createClass}</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {lang === "kk" ? "Псевдонимдер автоматты жасалады — серверде есімдер жүрмейді." : "Псевдонимы создаются автоматически — на сервер не уходят имена."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl">{cls.name} {cls.isDemo && <Badge className="ml-1 bg-seal text-primary-foreground">{d.demoBadge}</Badge>}</h1>
          <p className="text-sm text-muted-foreground">{cls.pseudonyms.length} {d.students} · {cls.lang === "kk" ? "қазақша" : "русский"} · {attempts.length > 0 ? syncPacketSize(attempts) : d.noData}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setActiveClass(null)} className="gap-1"><Users className="h-4 w-4" /> {d.myClasses}</Button>
          <Button size="sm" onClick={() => setView("paper")} className="gap-1"><Printer className="h-4 w-4" /> {d.stepPrint}</Button>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="space-y-4">
          <Card className="border-dashed">
            <CardContent className="p-8 text-center space-y-3">
              <p className="text-muted-foreground">{d.noData}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setView("paper")} className="gap-1"><Printer className="h-4 w-4" /> {d.stepPrint}</Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    // "as if photographed" — instant demo results for this class (badged demo)
                    const demo = generateDemoAttempts(cls, packs);
                    demo.forEach((a) => pushClassAttempt(cls.id, a));
                    toast({ title: d.heatmap, description: `${d.demoBadge} · 32 × ${d.asIfPhotographed}` });
                  }}
                  className="gap-1"
                >
                  {d.asIfPhotographed}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
          {/* TODAY: the one giant next step */}
          <Card className="border-2 border-seal/30 bg-accent/40">
            <CardContent className="p-4 flex flex-wrap items-center gap-3">
              <p className="font-semibold">{d.today}:</p>
              <Button onClick={() => setView("paper")} size="sm" className="gap-1"><Printer className="h-4 w-4" /> {d.stepPrint}</Button>
              <Button onClick={() => setView("paper")} size="sm" variant="outline" className="gap-1"><Printer className="h-4 w-4" /> {d.stepScan}</Button>
              <Button onClick={() => window.print()} size="sm" variant="outline" className="gap-1"><ClipboardList className="h-4 w-4" /> {d.stepPlan}</Button>
            </CardContent>
          </Card>

          {/* HEATMAP */}
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="font-display font-bold text-lg">{d.heatmap}</p>
                <p className="text-xs text-muted-foreground">{d.heatmapLegend}</p>
              </div>
              <div className="overflow-x-auto scroll-ink">
                <table className="text-sm border-separate border-spacing-y-1">
                  <thead>
                    <tr>
                      <th className="text-left pr-3 font-medium text-muted-foreground text-xs">{d.sheetPseudo}</th>
                      {SKILL_IDS.map((s) => (
                        <th key={s} className="px-1 font-medium text-muted-foreground text-xs pb-1">{SKILL_LABELS[lang][s]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cls.pseudonyms.map((pseudo) => {
                      const row = hm.get(pseudo);
                      return (
                        <tr key={pseudo}>
                          <td className="pr-3 whitespace-nowrap">{pseudo}</td>
                          {SKILL_IDS.map((s) => {
                            const cell = row ? skillScore(row[s].sum, row[s].n) : null;
                            return <td key={s} className="px-1"><HeatCell v={cell} /></td>;
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* TRAP AUTOPSY */}
            <Card>
              <CardContent className="p-5">
                <p className="font-display font-bold text-lg mb-3">{d.trapReport}</p>
                {totalTraps === 0 ? <p className="text-sm text-muted-foreground">—</p> : (
                  <div className="space-y-2.5">
                    {traps.slice(0, 5).map((tr) => {
                      const pct = Math.round((tr.hits / Math.max(totalTraps, 1)) * 100);
                      return (
                        <div key={tr.trapId}>
                          <div className="flex justify-between text-sm mb-1">
                            <span>{TRAP_NAMES[tr.trapId][lang]}</span>
                            <span className="text-muted-foreground">{tr.hits} {d.trapHit}</span>
                          </div>
                          <div className="h-3 rounded-sm bg-muted overflow-hidden">
                            <div className="h-full bg-seal/80" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* AT RISK + NEEDS HUMAN */}
            <Card>
              <CardContent className="p-5">
                <p className="font-display font-bold text-lg mb-1 flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-seal" /> {d.atRisk}</p>
                <p className="text-xs text-muted-foreground mb-3">{d.atRiskDesc}</p>
                {risk.length === 0 ? <p className="text-sm text-muted-foreground">—</p> : (
                  <ul className="text-sm space-y-1.5 scroll-ink">
                    {risk.slice(0, 10).map((r) => (
                      <li key={r.pseudo + r.weak} className="flex items-center justify-between rounded border px-3 py-1.5">
                        <span>{r.pseudo}</span>
                        <Badge variant="outline" className="text-xs">{SKILL_LABELS[lang][r.weak as SkillId]} · {Math.round(r.score * 100)}%</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* PAIRS */}
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-display font-bold text-lg flex items-center gap-2"><HeartHandshake className="h-5 w-5 text-seal" /> {d.pairsToday}</p>
                  <Button variant="outline" size="sm" onClick={() => setPairSeed((s) => s + 1)}>{d.regeneratePairs}</Button>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{d.pairsRule}</p>
                {pairs.length === 0 ? <p className="text-sm text-muted-foreground">—</p> : (
                  <ul className="text-sm space-y-1.5 scroll-ink">
                    {pairs.map((p, idx) => (
                      <li key={idx} className="rounded border px-3 py-1.5 flex items-center justify-between">
                        <span>{p.strong} + {p.weak}</span>
                        <Badge variant="outline" className="text-xs">{SKILL_LABELS[lang][p.skill]}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* LESSON PLAN */}
            {plan && (
              <Card>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="font-display font-bold text-lg">{d.lessonPlan}</p>
                    <Button variant="outline" size="sm" onClick={() => window.print()} className="gap-1"><Printer className="h-4 w-4" /> PDF</Button>
                  </div>
                  <div className="text-sm space-y-2">
                    <p><strong>{d.planGoal}:</strong> {plan.goal}</p>
                    <p><strong>{d.planText}:</strong> {packs.find((p) => p.id === plan.packId)?.title ?? "—"}</p>
                    <p><strong>{d.planPhrase}:</strong> <em className="font-display">{plan.phrase}</em></p>
                    {plan.personal.length > 0 && (
                      <p><strong>{d.planPersonal}:</strong> {plan.personal.join(", ")}</p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {plan.minutes.map((m) => (
                        <Badge key={m.phase} variant="outline">{m.phase} · {m.min}′</Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* PARENT CARDS */}
          <Card>
            <CardContent className="p-5">
              <p className="font-display font-bold text-lg mb-1 flex items-center gap-2"><MessageSquare className="h-5 w-5 text-seal" /> {d.parentCard}</p>
              <p className="text-xs text-muted-foreground mb-3">{d.parentCardNote}</p>
              <div className="grid gap-2 md:grid-cols-2">
                {cls.pseudonyms.slice(0, 8).map((pseudo) => {
                  const msg = parentReport(pseudo, attempts, cls.lang);
                  return (
                    <div key={pseudo} className="rounded-lg border bg-background p-3 flex items-start justify-between gap-2">
                      <p className="text-sm">{msg}</p>
                      <Button
                        size="sm" variant="ghost" aria-label={`${d.copy} ${pseudo}`}
                        onClick={() => { navigator.clipboard?.writeText(msg); toast({ description: d.copied }); }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* EXPORTS */}
          <div className="flex flex-wrap gap-2 justify-end">
            <Button
              variant="outline" size="sm" className="gap-1"
              onClick={() => {
                const csv = attemptsToCsv(attempts);
                const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = `${cls.name}-tusin.csv`;
                a.click(); URL.revokeObjectURL(a.href);
              }}
            >
              <FileDown className="h-4 w-4" /> {d.exportCsv}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
