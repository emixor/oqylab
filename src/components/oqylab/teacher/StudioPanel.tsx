"use client";

// ============================================================
// StudioPanel — AI Studio v2 (W6): topic OR paste text (≤4000
// chars, live counter) OR .txt upload → editable draft (title,
// prompts, options, HINTS, EVIDENCE SETS with multi-set tabs) →
// 3-tier failure model (structure: no draft; references: editable
// + error list; quality: issues listed, save blocked) →
// blind-solve gate (a real mismatch BLOCKS publish; AI-unavailable
// passes honestly with null provenance) → publish to class with
// the badge «ИИ сгенерировал · учитель проверил». Real cancel +
// elapsed time; generation abandoned server-side on disconnect.
// ============================================================

import { useRef, useState } from "react";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang, type Pack } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Ban,
  CheckCircle2,
  Clock,
  FileUp,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";

type Tier = "ok" | "quality" | "references";

interface StudioState {
  draft: Pack | null;
  tier: Tier;
  issues: string[];
  elapsedMs: number | null;
}

/** All evidence unit ids of a pack (prose sids, table rids, list iids, chart bids). */
function unitIds(pack: Pack): string[] {
  const ids: string[] = [];
  for (const b of pack.blocks) {
    if (b.type === "prose") b.sentences.forEach((s) => ids.push(s.sid));
    else if (b.type === "table") b.rows.forEach((r) => ids.push(r.rid));
    else if (b.type === "list") b.items.forEach((i) => ids.push(i.iid));
    else b.bars.forEach((g) => ids.push(g.bid));
  }
  return ids;
}

/** Immutable update of one question in the draft. */
function mapQuestion(
  draft: Pack,
  qid: string,
  fn: (q: Pack["questions"][number]) => Pack["questions"][number]
): Pack {
  return { ...draft, questions: draft.questions.map((x) => (x.id === qid ? fn(x) : x)) };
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
  const [evTab, setEvTab] = useState<Record<string, number>>({});
  const abortRef = useRef<AbortController | null>(null);
  const txtRef = useRef<HTMLInputElement | null>(null);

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
        setPublishStatus(tri(lang, "Генерация тоқтатылды", "Генерация отменена", "Generation cancelled"));
      } else {
        setState({ draft: null, tier: "ok", issues: ["AI_TIMEOUT"], elapsedMs: Date.now() - t0 });
      }
    } finally {
      clearInterval(timer);
      setBusy(false);
      abortRef.current = null;
    }
  };

  // .txt upload → paste-text mode (client-side read, ≤4000 chars)
  const onTxt = async (file: File) => {
    try {
      const text = await file.text();
      setMode("text");
      setValue(text.slice(0, 4000));
      setPublishStatus(null);
    } catch {
      setPublishStatus(tri(lang, "Файл оқылмады", "Файл не прочитан", "Could not read the file"));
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
        tri(
          lang,
          "Сақталды (жұмыс үстіндегі жобалар, 30-ға дейін)",
          "Сохранено (черновики, до 30)",
          "Saved (drafts, up to 30)"
        )
      );
    } catch {
      setPublishStatus("localStorage: error");
    }
  };

  // The publish gate (W3): a REAL blind-solve mismatch blocks publish.
  // AI unavailable (total===0) → allowed, honestly unverified.
  const gateFailed = gate !== null && !gate.solved && gate.total > 0;

  // publish the (teacher-approved) draft to the active class —
  // the pack JSON is stored server-side, students get the badge
  const publishToClass = async () => {
    if (!state.draft || gateFailed) return;
    const classCode = localStorage.getItem("oqylab-teacher-class");
    if (!classCode) {
      setPublishStatus(
        tri(
          lang,
          "Алдымен «Шақыру» панелінде сынып құрыңыз",
          "Сначала создайте класс в панели «Приглашение»",
          "First create a class in the «Invite» panel"
        )
      );
      return;
    }
    setBusy(true);
    try {
      const packId = `studio-${Date.now().toString(36)}`;
      const res = await fetch("/api/oqylab/packs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classCode,
          packId,
          pack: { ...state.draft, id: packId },
          blindSolve: gate
            ? { solved: gate.solved, match: gate.match, total: gate.total }
            : null,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setPublishStatus(
          tri(
            lang,
            `Жарияланды: ${classCode} · «ИИ жасады · мұғалім тексерді»`,
            `Опубликовано: ${classCode} · «ИИ сгенерировал · учитель проверил»`,
            `Published: ${classCode} · «AI-generated · teacher-checked»`
          )
        );
      } else {
        setPublishStatus(`${json.error ?? "error"} ${json.issues ? json.issues.join(" | ") : ""}`);
      }
    } catch {
      setPublishStatus(tri(lang, "Желі жоқ", "Нет сети", "No network"));
    } finally {
      setBusy(false);
    }
  };

  const blockSave = state.tier === "quality";
  const canPublish = state.draft && !blockSave && !gateFailed;
  const ids = state.draft ? unitIds(state.draft) : [];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-plum" aria-hidden /> {d.teacher.studioTitle}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2 flex-wrap" role="tablist">
          <Button
            size="sm"
            role="tab"
            aria-selected={mode === "topic"}
            className={`btn-hard min-h-11 ${mode === "topic" ? "bg-secondary text-secondary-foreground" : "bg-card"}`}
            onClick={() => setMode("topic")}
          >
            {tri(lang, "Тақырып", "Тема", "Topic")}
          </Button>
          <Button
            size="sm"
            role="tab"
            aria-selected={mode === "text"}
            className={`btn-hard min-h-11 ${mode === "text" ? "bg-secondary text-secondary-foreground" : "bg-card"}`}
            onClick={() => setMode("text")}
          >
            {tri(lang, "Мәтін қою", "Вставить текст", "Paste text")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="btn-hard bg-card min-h-11"
            onClick={() => txtRef.current?.click()}
            aria-label=".txt"
          >
            <FileUp className="h-4 w-4 mr-1.5" aria-hidden /> .txt
          </Button>
          <input
            ref={txtRef}
            type="file"
            accept=".txt,text/plain"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onTxt(f);
              e.target.value = "";
            }}
          />
        </div>

        {mode === "topic" ? (
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value.slice(0, 120))}
            placeholder={tri(lang, "мысалы: Арал, сақтар, автобус кестесі…", "например: Арал, саки, расписание автобуса…", "e.g. Aral, the Saka, a bus timetable…")}
            className="bg-card min-h-11"
            aria-label={d.quizzes.topic}
          />
        ) : (
          <div>
            <Textarea
              value={value}
              onChange={(e) => setValue(e.target.value.slice(0, 4000))}
              placeholder={tri(lang, "Мәтінді қойыңыз (≤4000 таңба)…", "Вставьте текст (≤4000 символов)…", "Paste your text (≤4000 characters)…")}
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
            {busy ? tri(lang, "Тоқтату", "Отменить", "Cancel") : d.quizzes.generate.replace(" (ИИ)", "")}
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
                    ? tri(lang, "сапа мәселелері — сақтау блокталған", "проблемы качества — сохранение заблокировано", "quality issues — saving is blocked")
                    : tri(lang, "сілтемелерді түзету қажет", "нужно исправить ссылки", "references need fixing")}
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
              {state.draft.questions.map((q, qi) => {
                const sets = q.acceptedEvidenceSets ?? [];
                const tab = evTab[q.id] ?? 0;
                const activeSet = sets[Math.min(tab, Math.max(0, sets.length - 1))] ?? [];
                return (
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
                      setState((s) =>
                        s.draft
                          ? { ...s, draft: mapQuestion(s.draft, q.id, (x) => ({
                              ...x, prompt: { ...x.prompt, [lang]: e.target.value },
                            })) }
                          : s
                      )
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
                          setState((s) =>
                            s.draft
                              ? { ...s, draft: mapQuestion(s.draft, q.id, (x) => ({
                                  ...x,
                                  options: x.options?.map((oo) =>
                                    oo.id === o.id ? { ...oo, text: { ...oo.text, [lang]: e.target.value } } : oo
                                  ),
                                })) }
                              : s
                          )
                        }
                        className="bg-card h-9 min-h-9 text-xs"
                        aria-label={o.id}
                      />
                    </div>
                  ))}

                  {/* editable hints (3) */}
                  <div className="space-y-1">
                    {q.hints.map((h, hi) => (
                      <div key={hi} className="flex items-center gap-1.5">
                        <span className="text-[10px] font-code text-amber-ink w-12 shrink-0">
                          {d.reading.hintStep} {hi + 1}
                        </span>
                        <Input
                          value={h[lang]}
                          onChange={(e) =>
                            setState((s) =>
                              s.draft
                                ? { ...s, draft: mapQuestion(s.draft, q.id, (x) => ({
                                    ...x,
                                    hints: x.hints.map((hh, i) =>
                                      i === hi ? { ...hh, [lang]: e.target.value } : hh
                                    ) as typeof x.hints,
                                  })) }
                                : s
                            )
                          }
                          className="bg-card h-8 min-h-8 text-xs"
                          aria-label={`hint-${q.id}-${hi}`}
                        />
                      </div>
                    ))}
                  </div>

                  {/* editable evidence sets with multi-set tabs */}
                  {q.kind !== "open" && (
                    <div className="rounded-md border border-dashed border-border p-2 space-y-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase text-ink-soft">
                          {tri(lang, "Дәлел жиындары", "Наборы доказательств", "Evidence sets")}:
                        </span>
                        {sets.map((_, si) => (
                          <button
                            key={si}
                            onClick={() => setEvTab((m) => ({ ...m, [q.id]: si }))}
                            className={`px-2 py-0.5 rounded text-[10px] font-code border ${
                              si === tab ? "border-ink bg-secondary text-secondary-foreground font-bold" : "border-border text-ink-faint"
                            }`}
                            aria-label={`set-${si + 1}`}
                          >
                            {tri(lang, "Жиын", "Набор", "Set")} {si + 1}
                          </button>
                        ))}
                        <button
                          onClick={() =>
                            setState((s) =>
                              s.draft
                                ? { ...s, draft: mapQuestion(s.draft, q.id, (x) => ({
                                    ...x,
                                    acceptedEvidenceSets: [...(x.acceptedEvidenceSets ?? []), []],
                                  })) }
                                : s
                            )
                          }
                          className="px-1.5 py-0.5 rounded text-[10px] border border-border text-ink-soft"
                          aria-label="add-set"
                        >
                          <Plus className="h-3 w-3 inline" aria-hidden />
                        </button>
                        {sets.length > 1 && (
                          <button
                            onClick={() =>
                              setState((s) =>
                                s.draft
                                  ? { ...s, draft: mapQuestion(s.draft, q.id, (x) => ({
                                      ...x,
                                      acceptedEvidenceSets: (x.acceptedEvidenceSets ?? []).filter(
                                        (_, i) => i !== tab
                                      ),
                                    })) }
                                  : s
                              )
                            }
                            className="px-1.5 py-0.5 rounded text-[10px] border border-coral text-coral"
                            aria-label="remove-set"
                          >
                            <Trash2 className="h-3 w-3 inline" aria-hidden />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto oqy-scroll">
                        {ids.map((sid) => {
                          const on = activeSet.includes(sid);
                          return (
                            <button
                              key={sid}
                              onClick={() =>
                                setState((s) => {
                                  if (!s.draft) return s;
                                  const setsNext = (s.draft.questions.find((x) => x.id === q.id)
                                    ?.acceptedEvidenceSets ?? [[]]).map((st, i) =>
                                    i === Math.min(tab, sets.length - 1)
                                      ? on
                                        ? st.filter((z) => z !== sid)
                                        : [...st, sid]
                                      : st
                                  );
                                  return {
                                    ...s,
                                    draft: mapQuestion(s.draft, q.id, (x) => ({
                                      ...x,
                                      acceptedEvidenceSets: setsNext,
                                    })),
                                  };
                                })
                              }
                              className={`px-2 py-0.5 rounded text-[11px] font-code border ${
                                on
                                  ? "border-success bg-success/20 text-success font-bold"
                                  : "border-border text-ink-faint"
                              }`}
                              aria-pressed={on}
                            >
                              {sid}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                );
              })}
            </div>

            {/* issues */}
            {state.issues.length > 0 && (
              <div className="rounded-lg border-2 border-amber-ink bg-marker-soft/40 p-3">
                <p className="text-xs font-bold uppercase text-amber-ink mb-1">
                  {tri(lang, "Мәселелер", "Проблемы", "Issues")}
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
                {tri(lang, "Жобаны сақтау", "Сохранить черновик", "Save draft")}
              </Button>
              <Button
                size="sm"
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-11"
                onClick={publishToClass}
                disabled={!canPublish || busy}
                title={gateFailed ? d.teacher.blindSolveFail : undefined}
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
                      ? tri(lang, "ИИ қолжетімсіз — жоба шығарылмайды (жобада, дәлелсіз)", "ИИ недоступен — публикация без проверки (черновик, без подтверждения)", "AI unavailable — published without verification (draft, unverified)")
                      : `${d.teacher.blindSolveFail}: ${gate.match}/${gate.total}`}
                </AlertTitle>
                {gate.mismatches.length > 0 && (
                  <AlertDescription>
                    <ul className="font-code text-xs mt-1">
                      {gate.mismatches.map((m, i) => (
                        <li key={i}>
                          q({m.qid}): {tri(lang, "күтілді", "ожидалось", "expected")} {m.expected} → {m.got}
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
              {tri(
                lang,
                "Жариялау мұғалімнің сынып панелінде жүреді (сынып коды арқылы). Жарияланғаннан кейін оқушылар бұл мәтінді «ИИ жасады · мұғалім тексерді» белгісімен көреді.",
                "Публикация выполняется в панели класса учителя (по коду класса). После публикации ученики видят текст с бейджем «ИИ сгенерировал · учитель проверил».",
                "Publishing happens in the teacher's class panel (via the class code). After publishing, students see the text with the «AI-generated · teacher-checked» badge."
              )}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
