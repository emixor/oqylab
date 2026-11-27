"use client";

// ============================================================
// StudioPanel — AI Studio v2 (W6): topic OR paste text (≤4000
// chars, live counter) → editable draft → 3-tier failure model
// (structure: no draft; references: editable + error list;
// quality: issues listed, save blocked) → blind-solve gate →
// publish to class with the badge «ИИ сгенерировал · учитель
// проверил». Real cancel + elapsed time; generation abandoned
// server-side when the browser disconnects.
// ============================================================

import { useRef, useState } from "react";
import { t } from "@/lib/oqylab/i18n";
import type { Lang, Pack } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Ban, CheckCircle2, Clock, Play, Save, Sparkles, XCircle } from "lucide-react";

type Tier = "ok" | "quality" | "references";

interface StudioState {
  draft: Pack | null;
  tier: Tier;
  issues: string[];
  elapsedMs: number | null;
}

export function StudioPanel({ lang }: { lang: Lang }) {
  const d = t(lang);
  const [mode, setMode] = useState<"topic" | "text">("topic");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [state, setState] = useState<StudioState>({ draft: null, tier: "ok", issues: [], elapsedMs: null });
  const [gate, setGate] = useState<null | { solved: boolean; match: number; total: number; mismatches: Array<{ qid: string; expected: string; got: string }> }>(null);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const generate = async () => {
    if (!value.trim() || busy) return;
    setBusy(true);
    setElapsed(0);
    setGate(null);
    setPublishStatus(null);
    const t0 = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - t0), 500);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch("/api/oqylab/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, value, lang }),
        signal: ctrl.signal,
      });
      const json = await res.json();
      if (json.ok && json.data?.draft) {
        setState({
          draft: json.data.draft as Pack,
          tier: json.data.tier as Tier,
          issues: json.data.issues ?? [],
          elapsedMs: Date.now() - t0,
        });
      } else {
        setState({ draft: null, tier: "ok", issues: [json.error ?? "AI_NOT_CONFIGURED"], elapsedMs: Date.now() - t0 });
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setPublishStatus(lang === "kk" ? "Генерация тоқтатылды" : "Генерация отменена");
      } else {
        setState({ draft: null, tier: "ok", issues: ["AI_TIMEOUT"], elapsedMs: Date.now() - t0 });
      }
    } finally {
      clearInterval(timer);
      setBusy(false);
      abortRef.current = null;
    }
  };

  const runBlindSolve = async () => {
    if (!state.draft) return;
    setGate(null);
    try {
      const res = await fetch("/api/oqylab/blind-solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pack: state.draft, lang }),
      });
      const json = await res.json();
      if (json.ok) {
        setGate({
          solved: json.data.solved === true,
          match: json.data.match ?? 0,
          total: json.data.total ?? 0,
          mismatches: json.data.mismatches ?? [],
        });
      }
    } catch {
      setGate({ solved: false, match: 0, total: 0, mismatches: [] });
    }
  };

  const saveDraft = () => {
    if (!state.draft) return;
    try {
      const existing = JSON.parse(localStorage.getItem("oqylab-studio-drafts") ?? "[]") as Pack[];
      const next = [state.draft, ...existing].slice(0, 30);
      localStorage.setItem("oqylab-studio-drafts", JSON.stringify(next));
      setPublishStatus(
        lang === "kk"
          ? "Сақталды (жұмыс үстіндегі жобалар, 30-ға дейін)"
          : "Сохранено (черновики, до 30)"
      );
    } catch {
      setPublishStatus("localStorage: error");
    }
  };

  // publish the (teacher-approved) draft to the active class —
  // the pack JSON is stored server-side, students get the badge
  const publishToClass = async () => {
    if (!state.draft) return;
    const classCode = localStorage.getItem("oqylab-teacher-class");
    if (!classCode) {
      setPublishStatus(
        lang === "kk"
          ? "Алдымен «Шақыру» панелінде сынып құрыңыз"
          : "Сначала создайте класс в панели «Приглашение»"
      );
      return;
    }
    setBusy(true);
    try {
      const packId = `studio-${Date.now().toString(36)}`;
      const res = await fetch("/api/oqylab/packs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classCode, packId, pack: { ...state.draft, id: packId } }),
      });
      const json = await res.json();
      if (json.ok) {
        setPublishStatus(
          lang === "kk"
            ? `Жарияланды: ${classCode} · «ИИ жасады · мұғалім тексерді»`
            : `Опубликовано: ${classCode} · «ИИ сгенерировал · учитель проверил»`
        );
      } else {
        setPublishStatus(`${json.error ?? "error"} ${json.issues ? json.issues.join(" | ") : ""}`);
      }
    } catch {
      setPublishStatus(lang === "kk" ? "Желі жоқ" : "Нет сети");
    } finally {
      setBusy(false);
    }
  };

  const blockSave = state.tier === "quality";
  const canPublish = state.draft && !blockSave;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-plum" aria-hidden /> {d.teacher.studioTitle}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2" role="tablist">
          <Button
            size="sm"
            role="tab"
            aria-selected={mode === "topic"}
            className={`btn-hard min-h-11 ${mode === "topic" ? "bg-secondary text-secondary-foreground" : "bg-card"}`}
            onClick={() => setMode("topic")}
          >
            {lang === "kk" ? "Тақырып" : "Тема"}
          </Button>
          <Button
            size="sm"
            role="tab"
            aria-selected={mode === "text"}
            className={`btn-hard min-h-11 ${mode === "text" ? "bg-secondary text-secondary-foreground" : "bg-card"}`}
            onClick={() => setMode("text")}
          >
            {lang === "kk" ? "Мәтін қою" : "Вставить текст"}
          </Button>
        </div>

        {mode === "topic" ? (
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value.slice(0, 120))}
            placeholder={lang === "kk" ? "мысалы: Арал, сақтар, автобус кестесі…" : "например: Арал, саки, расписание автобуса…"}
            className="bg-card min-h-11"
            aria-label={d.quizzes.topic}
          />
        ) : (
          <div>
            <Textarea
              value={value}
              onChange={(e) => setValue(e.target.value.slice(0, 4000))}
              placeholder={lang === "kk" ? "Мәтінді қойыңыз (≤4000 таңба)…" : "Вставьте текст (≤4000 символов)…"}
              className="bg-card min-h-24"
              aria-label="text"
            />
            <p className={`text-xs font-code mt-1 ${value.length > 3800 ? "text-coral font-bold" : "text-ink-faint"}`}>
              {value.length}/4000
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2 items-center">
          <Button
            className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
            onClick={generate}
            disabled={busy || !value.trim()}
          >
            {busy ? <Ban className="h-4 w-4 mr-1.5" aria-hidden /> : <Play className="h-4 w-4 mr-1.5" aria-hidden />}
            {busy ? (lang === "kk" ? "Тоқтату" : "Отменить") : d.quizzes.generate.replace(" (ИИ)", "")}
          </Button>
          {busy && (
            <span className="text-sm text-muted-foreground flex items-center gap-1 font-code">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {(elapsed / 1000).toFixed(1)}s
            </span>
          )}
        </div>

        {/* error taxonomy */}
        {!state.draft && state.issues.length > 0 && (
          <Alert className="border-2 border-coral bg-coral/10">
            <XCircle className="h-4 w-4 text-coral" aria-hidden />
            <AlertTitle className="font-bold">{d.common.error}</AlertTitle>
            <AlertDescription className="font-code text-xs">{state.issues.join(" | ")}</AlertDescription>
          </Alert>
        )}

        {/* draft */}
        {state.draft && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={
                  state.tier === "ok"
                    ? "bg-success text-white"
                    : state.tier === "quality"
                      ? "bg-amber-ink text-white"
                      : "bg-plum text-white"
                }
              >
                {state.tier === "ok"
                  ? d.common.done
                  : state.tier === "quality"
                    ? lang === "kk" ? "сапа мәселелері — сақтау блокталған" : "проблемы качества — сохранение заблокировано"
                    : lang === "kk" ? "сілтемелерді түзету қажет" : "нужно исправить ссылки"}
              </Badge>
              {state.elapsedMs != null && (
                <span className="text-xs text-ink-faint font-code">
                  {(state.elapsedMs / 1000).toFixed(1)}s
                </span>
              )}
              <Badge variant="outline" className="border-plum text-plum">
                {d.common.aiGenerated}
              </Badge>
            </div>

            {/* editable title */}
            <Input
              value={state.draft.title[lang]}
              onChange={(e) =>
                setState((s) =>
                  s.draft
                    ? { ...s, draft: { ...s.draft, title: { ...s.draft.title, [lang]: e.target.value } } }
                    : s
                )
              }
              className="bg-card font-bold min-h-11"
              aria-label="title"
            />

            {/* editable questions */}
            <div className="space-y-2 max-h-72 overflow-y-auto oqy-scroll pr-1">
              {state.draft.questions.map((q, qi) => (
                <div key={q.id} className="rounded-lg border-2 border-border p-2.5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-ink-faint font-code">
                    <span>{q.id}</span>
                    <span>{q.skill}</span>
                    <span>{q.kind}</span>
                    <span>L{q.level}</span>
                  </div>
                  <Input
                    value={q.prompt[lang]}
                    onChange={(e) =>
                      setState((s) => {
                        if (!s.draft) return s;
                        const questions = s.draft.questions.map((x) =>
                          x.id === q.id ? { ...x, prompt: { ...x.prompt, [lang]: e.target.value } } : x
                        );
                        return { ...s, draft: { ...s.draft, questions } };
                      })
                    }
                    className="bg-card min-h-11 text-sm"
                    aria-label={`q${qi + 1}`}
                  />
                  {q.options?.map((o) => (
                    <div key={o.id} className="flex items-center gap-1.5">
                      <span className={`text-xs font-code w-10 ${o.id === q.correct ? "text-success font-bold" : "text-ink-faint"}`}>
                        {o.id === q.correct ? "✓" : o.id}
                      </span>
                      <Input
                        value={o.text[lang]}
                        onChange={(e) =>
                          setState((s) => {
                            if (!s.draft) return s;
                            const questions = s.draft.questions.map((x) =>
                              x.id === q.id
                                ? {
                                    ...x,
                                    options: x.options?.map((oo) =>
                                      oo.id === o.id ? { ...oo, text: { ...oo.text, [lang]: e.target.value } } : oo
                                    ),
                                  }
                                : x
                            );
                            return { ...s, draft: { ...s.draft, questions } };
                          })
                        }
                        className="bg-card h-9 min-h-9 text-xs"
                        aria-label={o.id}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* issues */}
            {state.issues.length > 0 && (
              <div className="rounded-lg border-2 border-amber-ink bg-marker-soft/40 p-3">
                <p className="text-xs font-bold uppercase text-amber-ink mb-1">
                  {lang === "kk" ? "Мәселелер" : "Проблемы"}
                </p>
                <ul className="list-disc pl-4 text-xs space-y-0.5 font-code">
                  {state.issues.map((iss, i) => (
                    <li key={i}>{iss}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* gates + actions */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="btn-hard bg-card min-h-11"
                onClick={runBlindSolve}
                disabled={busy}
              >
                <Sparkles className="h-4 w-4 mr-1.5" aria-hidden /> {d.teacher.blindSolve}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="btn-hard bg-card min-h-11"
                onClick={saveDraft}
                disabled={blockSave}
              >
                <Save className="h-4 w-4 mr-1.5" aria-hidden />
                {lang === "kk" ? "Жобаны сақтау" : "Сохранить черновик"}
              </Button>
              <Button
                size="sm"
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={publishToClass}
                disabled={blockSave || busy}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden />
                {d.teacher.publishPacks}
              </Button>
            </div>

            {gate && (
              <Alert
                className={
                  gate.solved
                    ? "border-2 border-success bg-success/10"
                    : "border-2 border-coral bg-coral/10"
                }
              >
                {gate.solved ? (
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                ) : (
                  <XCircle className="h-4 w-4 text-coral" aria-hidden />
                )}
                <AlertTitle className="text-sm font-bold">
                  {gate.solved
                    ? `${d.teacher.blindSolveOk}: ${gate.match}/${gate.total}`
                    : gate.total === 0
                      ? (lang === "kk" ? "ИИ қолжетімсіз — қақпа өтпейді (жобада)" : "ИИ недоступен — ворота не пройдены (черновик)")
                      : `${d.teacher.blindSolveFail}: ${gate.match}/${gate.total}`}
                </AlertTitle>
                {gate.mismatches.length > 0 && (
                  <AlertDescription>
                    <ul className="font-code text-xs mt-1">
                      {gate.mismatches.map((m, i) => (
                        <li key={i}>
                          q({m.qid}): {lang === "kk" ? "күтілді" : "ожидалось"} {m.expected} → {m.got}
                        </li>
                      ))}
                    </ul>
                  </AlertDescription>
                )}
              </Alert>
            )}

            {publishStatus && (
              <p className="text-sm text-secondary font-semibold" role="status">
                {publishStatus}
              </p>
            )}
            <p className="text-xs text-muted-foreground border-l-4 border-secondary pl-3">
              {lang === "kk"
                ? "Жариялау мұғалімнің сынып панелінде жүреді (сынып коды арқылы). Жарияланғаннан кейін оқушылар бұл мәтінді «ИИ жасады · мұғалім тексерді» белгісімен көреді."
                : "Публикация выполняется в панели класса учителя (по коду класса). После публикации ученики видят текст с бейджем «ИИ сгенерировал · учитель проверил»."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
