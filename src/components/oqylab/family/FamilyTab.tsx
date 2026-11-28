"use client";

// ============================================================
// FamilyTab — «Отбасы / Семья». Three warm sections, zero
// pressure (family mode = no timer, no scoring):
//   1. «Отбасымен бірге» — co-reading: the voice reads ONLY the
//      question (never the answer), the family discusses aloud.
//   2. «SMS-Ойлан» — the button-phone simulator: 3 SMS bubbles,
//      reply "1A", ladder hint back (never the answer).
//   3. «Ата-анаға есеп» — the on-device parent report shared to
//      WhatsApp / Telegram.
// ============================================================

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { useOqyX } from "@/lib/oqylab/xstore";
import { t } from "@/lib/oqylab/i18n";
import { FAMILY_STRINGS } from "@/lib/oqylab/family";
import {
  SMS_MAX,
  SMS_STRINGS,
  buildSmsCard,
  parseSmsReply,
  smsHint,
} from "@/lib/oqylab/sms";
import {
  PARENT_STRINGS,
  parentCard,
  telegramText,
  whatsappUrl,
} from "@/lib/oqylab/parentReport";
import { pickBi, tri, type Lang } from "@/lib/oqylab/schema";
import { REGULAR_PACKS } from "@/data/packs";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Check,
  Copy,
  MessageSquare,
  Phone,
  Send,
  Users,
  Volume2,
} from "lucide-react";

// ---------- clipboard (navigator.clipboard + execCommand fallback) ----------

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    if (typeof document === "undefined") return false;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Short label for select items (long prompts stay in the card). */
function shortLabel(s: string, n = 60): string {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/** speechSynthesis availability never changes mid-session — no-op subscribe. */
function subscribeNoop(): () => void {
  return () => {};
}

type SmsResult = "correct" | "wrong" | "format" | null;

export function FamilyTab() {
  // core store — profile / θ / diagnostics feed the parent report
  const profile = useOqyLab((s) => s.profile);
  const theta = useOqyLab((s) => s.theta);
  const diagnosticBefore = useOqyLab((s) => s.diagnosticBefore);
  const diagnosticAfter = useOqyLab((s) => s.diagnosticAfter);
  const streakDays = useOqyLab((s) => s.streakDays);
  // extension store — the SMS exchange log (addSms)
  const addSms = useOqyX((s) => s.addSms);

  const lang: Lang = profile?.lang ?? "kk";
  const f = FAMILY_STRINGS[lang];
  const smsS = SMS_STRINGS[lang];
  const pS = PARENT_STRINGS[lang];
  const c = t(lang).common;

  // ---- section 1: co-reading state ----
  const [packId, setPackId] = useState<string>(REGULAR_PACKS[0]?.id ?? "");
  const [questionId, setQuestionId] = useState<string>("");
  const [whoReads, setWhoReads] = useState<"parent" | "child">("parent");
  const [discussed, setDiscussed] = useState(false);

  // ---- section 2: SMS simulator state ----
  const [smsSent, setSmsSent] = useState(false);
  const [smsReply, setSmsReply] = useState("");
  const [smsCheckedReply, setSmsCheckedReply] = useState<string | null>(null);
  const [smsResult, setSmsResult] = useState<SmsResult>(null);
  const [smsHintText, setSmsHintText] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  // ---- section 3: parent report state ----
  const [parentText, setParentText] = useState<string | null>(null);
  const [parentCopied, setParentCopied] = useState(false);

  // TTS support is read via useSyncExternalStore: the server
  // snapshot is false, the client snapshot is probed after
  // hydration — no mismatch, no setState-in-effect (the muted
  // note renders first, the button appears once we know).
  const ttsOk = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false
  );

  // ---- derived: pack + questions ----
  const pack = useMemo(
    () => REGULAR_PACKS.find((p) => p.id === packId) ?? REGULAR_PACKS[0],
    [packId]
  );

  // family discussion questions: evaluate/interpret first (they
  // invite talk, not fact-hunting); any question as a fallback
  const discussQuestions = useMemo(() => {
    if (!pack) return [];
    const deep = pack.questions.filter(
      (q) => q.skill === "evaluate" || q.skill === "interpret"
    );
    return deep.length > 0 ? deep : pack.questions;
  }, [pack]);

  const question =
    discussQuestions.find((q) => q.id === questionId) ?? discussQuestions[0];

  // SMS lane: the SAME pack+question as section 1; if it has no
  // options (open/numeric kinds), fall back to the pack's first
  // choice-kind question so the "1A" reply format always applies
  const smsQuestion = useMemo(() => {
    if (!pack) return null;
    if (question?.options && question.correct) return question;
    return (
      pack.questions.find(
        (q) => q.kind === "choice" && q.options && q.correct
      ) ?? null
    );
  }, [pack, question]);

  // the text slice for message 1: the pack's first prose block
  const smsText = useMemo(() => {
    if (!pack) return "";
    const prose = pack.blocks.find((b) => b.type === "prose");
    if (!prose || prose.type !== "prose") return "";
    return prose.sentences.map((s) => s.text[lang]).join(" ");
  }, [pack, lang]);

  const smsChunks = useMemo(() => {
    if (!smsQuestion) return null;
    return buildSmsCard(smsText, pickBi(smsQuestion.prompt, lang), lang);
  }, [smsQuestion, smsText, lang]);

  // expected option letter (index of the correct option → A, B, C…)
  const correctLetter = useMemo(() => {
    if (!smsQuestion?.options || !smsQuestion.correct) return null;
    const idx = smsQuestion.options.findIndex(
      (o) => o.id === smsQuestion.correct
    );
    return idx >= 0 ? String.fromCharCode(65 + idx) : null;
  }, [smsQuestion]);

  // stop the voice when the question changes or the tab unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [question?.id]);

  // The voice reads ONLY the question — never options, never the
  // answer, never the hints (family mode keeps the thinking human).
  const speakQuestion = () => {
    if (!ttsOk || !question) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(question.prompt[lang]);
    u.lang = tri(lang, "kk-KZ", "ru-RU", "en-US");
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const resetSms = () => {
    setSmsSent(false);
    setSmsReply("");
    setSmsCheckedReply(null);
    setSmsResult(null);
    setSmsHintText(null);
    setCopiedIdx(null);
  };

  const onPackChange = (id: string) => {
    setPackId(id);
    setQuestionId("");
    setDiscussed(false);
    resetSms();
  };

  const onQuestionChange = (id: string) => {
    setQuestionId(id);
    setDiscussed(false);
    resetSms();
  };

  const sendSms = () => {
    if (!smsChunks) return;
    setSmsSent(true);
    setSmsReply("");
    setSmsCheckedReply(null);
    setSmsResult(null);
    setSmsHintText(null);
    setCopiedIdx(null);
  };

  const checkSms = () => {
    if (!smsQuestion || !smsChunks || !correctLetter || !pack) return;
    const answers = parseSmsReply(smsReply);
    const first = answers[0];
    if (!first) {
      setSmsResult("format");
      setSmsHintText(null);
      return;
    }
    // record the exchange (simulator — the real gateway comes later)
    addSms({
      packId: pack.id,
      questionId: smsQuestion.id,
      sent: smsChunks,
      replies: [smsReply],
      ts: Date.now(),
    });
    setSmsCheckedReply(smsReply);
    if (first.letter === correctLetter) {
      setSmsResult("correct");
      setSmsHintText(null);
    } else {
      // ladder hint, strategy level — never the answer
      setSmsResult("wrong");
      setSmsHintText(smsHint(pickBi(smsQuestion.hints[0], lang), lang));
    }
  };

  const makeParentReport = () => {
    setParentCopied(false);
    setParentText(
      parentCard(
        {
          firstName: profile?.name ?? "",
          theta,
          diagBefore: diagnosticBefore?.scores ?? null,
          diagAfter: diagnosticAfter?.scores ?? null,
          streak: streakDays,
        },
        lang
      )
    );
  };

  const copyParentText = async () => {
    if (!parentText) return;
    const ok = await copyToClipboard(telegramText(parentText));
    if (ok) {
      setParentCopied(true);
      window.setTimeout(() => setParentCopied(false), 1800);
    }
  };

  const copyChunk = async (idx: number, chunk: string) => {
    const ok = await copyToClipboard(chunk);
    if (ok) {
      setCopiedIdx(idx);
      window.setTimeout(
        () => setCopiedIdx((cur) => (cur === idx ? null : idx)),
        1600
      );
    }
  };

  // ---- empty guard (no validated regular packs — shouldn't happen) ----
  if (!pack) {
    return (
      <div className="space-y-4 pb-8">
        <div className="pt-2">
          <h2 className="font-bold text-2xl flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" aria-hidden />{" "}
            {t(lang).tabs.family}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">{f.empty}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {/* header */}
      <div className="pt-2">
        <h2 className="font-bold text-2xl flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" aria-hidden />{" "}
          {t(lang).tabs.family}
        </h2>
        <p className="hand-note text-base mt-1">{f.subtitle}</p>
      </div>

      {/* ============ 1 — family co-reading ============ */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" aria-hidden /> {f.title}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* pack select */}
          <div className="space-y-1.5">
            <label
              htmlFor="family-pack"
              className="text-sm font-semibold text-ink"
            >
              {smsS.pickPack}
            </label>
            <Select value={pack.id} onValueChange={onPackChange}>
              <SelectTrigger
                id="family-pack"
                className="w-full min-h-11 border-2 border-ink bg-card font-semibold"
                aria-label={smsS.pickPack}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REGULAR_PACKS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* question select (evaluate/interpret preferred) */}
          {discussQuestions.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="family-question"
                className="text-sm font-semibold text-ink"
              >
                {f.pickQuestion}
              </label>
              <Select
                value={question?.id ?? ""}
                onValueChange={onQuestionChange}
              >
                <SelectTrigger
                  id="family-question"
                  className="w-full min-h-11 border-2 border-ink bg-card font-semibold"
                  aria-label={f.pickQuestion}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {discussQuestions.map((q, i) => (
                    <SelectItem key={q.id} value={q.id}>
                      {shortLabel(`${i + 1}. ${q.prompt[lang]}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* the question itself — the only thing the voice ever reads */}
          {question && (
            <div className="rounded-lg border-2 border-ink bg-paper-deep p-4">
              <p className="font-bold text-base leading-snug text-ink">
                {question.prompt[lang]}
              </p>
            </div>
          )}

          {/* who reads aloud */}
          <div>
            <p className="text-sm font-semibold text-ink mb-1.5">{f.whoReads}</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["parent", f.readsParent],
                  ["child", f.readsChild],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWhoReads(mode)}
                  aria-pressed={whoReads === mode}
                  className={`btn-hard rounded-lg min-h-11 px-3 text-sm font-semibold border-2 border-ink text-center ${
                    whoReads === mode
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-card text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* voice prompt — question only, never the answer */}
          {ttsOk ? (
            <Button
              variant="outline"
              className="btn-hard bg-card min-h-11 font-semibold"
              onClick={speakQuestion}
              disabled={!question}
            >
              <Volume2 className="h-4 w-4" aria-hidden /> {f.listen}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 min-h-11">
              <Volume2
                className="h-4 w-4 text-ink-faint shrink-0"
                aria-hidden
              />{" "}
              {f.voiceOff}
            </p>
          )}
          <p className="text-xs text-ink-soft">{f.voicePrompt}</p>

          {/* discussed → family done */}
          <label
            htmlFor="family-discussed"
            className="flex items-center gap-2.5 min-h-11 cursor-pointer select-none w-fit"
          >
            <Checkbox
              id="family-discussed"
              checked={discussed}
              onCheckedChange={(v) => setDiscussed(v === true)}
              className="size-5 border-2 border-ink"
              aria-label={f.discussed}
            />
            <span className="text-sm font-semibold text-ink">{f.discussed}</span>
          </label>
          {discussed && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-2 border-ink bg-success text-white font-code">
                {f.familyDone}
              </Badge>
              <span className="text-xs text-ink-soft">{f.nextStep}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============ 2 — SMS-Ойлан simulator ============ */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Phone className="h-4 w-4" aria-hidden /> {f.smsTitle}
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-2 border-ink font-code text-[10px] whitespace-normal text-left max-w-[220px]"
            >
              {smsS.demo}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{f.smsSubtitle}</p>
          <p className="text-xs text-ink-soft font-code">
            {smsS.pickPack}: {pack.title[lang]}
          </p>

          {!smsQuestion ? (
            <p className="text-sm text-muted-foreground">{f.empty}</p>
          ) : (
            <>
              <Button
                className="btn-hard bg-primary text-primary-foreground min-h-11 font-semibold"
                onClick={sendSms}
                disabled={!smsChunks}
              >
                <Send className="h-4 w-4" aria-hidden /> {f.smsSend}
              </Button>

              {smsSent && smsChunks && (
                <div
                  className="rounded-2xl border-2 border-ink bg-paper-deep p-3 space-y-2.5"
                  aria-live="polite"
                >
                  {/* the 3 outbound chunks — [1] text, [2] question, [3] "…" */}
                  {smsChunks.map((chunk, i) => (
                    <div key={i} className="flex items-end gap-1.5 max-w-full">
                      <div
                        className={`rounded-2xl rounded-bl-sm border-2 border-ink px-3 py-2 font-code text-sm leading-snug break-words max-w-[calc(100%-3.25rem)] ${
                          i === 2
                            ? "border-dashed bg-paper-deep text-ink-faint"
                            : "bg-card text-ink"
                        }`}
                      >
                        {chunk}
                        <span className="block text-[10px] text-ink-faint mt-1">
                          {chunk.length}/{SMS_MAX}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyChunk(i, chunk)}
                        className="h-11 w-11 shrink-0 rounded-lg border-2 border-ink bg-card btn-hard flex items-center justify-center"
                        aria-label={
                          copiedIdx === i ? c.copied : `${c.copy} ${i + 1}/3`
                        }
                        title={copiedIdx === i ? c.copied : c.copy}
                      >
                        {copiedIdx === i ? (
                          <Check className="h-4 w-4" aria-hidden />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden />
                        )}
                      </button>
                    </div>
                  ))}

                  {/* the reply as it was checked (student's outgoing) */}
                  {smsCheckedReply !== null && (
                    <div className="flex justify-end">
                      <div className="rounded-2xl rounded-br-sm border-2 border-ink bg-primary text-primary-foreground px-3 py-2 font-code text-sm max-w-[92%] break-words">
                        {smsCheckedReply}
                      </div>
                    </div>
                  )}

                  {/* reply result: format error / correct / ladder hint */}
                  {smsResult === "format" && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl rounded-bl-sm border-2 border-ink bg-card px-3 py-2 font-code text-sm text-ink">
                        {smsS.wrongFormat}
                      </div>
                    </div>
                  )}
                  {smsResult === "correct" && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl rounded-bl-sm border-2 border-success bg-card px-3 py-2 text-sm font-semibold text-success max-w-[92%]">
                        {f.smsCorrect}
                      </div>
                    </div>
                  )}
                  {smsResult === "wrong" && smsHintText && (
                    <div className="space-y-1">
                      <p className="text-xs text-ink-soft font-semibold">
                        {f.smsWrong}
                      </p>
                      <div className="flex flex-col items-start">
                        <span className="text-[10px] font-code text-ink-soft mb-0.5">
                          {f.smsHintSent}
                        </span>
                        <div className="rounded-2xl rounded-bl-sm border-2 border-ink bg-card px-3 py-2 font-code text-sm text-ink max-w-[92%] break-words">
                          {smsHintText}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* reply + check */}
              <div className="flex gap-2">
                <Input
                  value={smsReply}
                  onChange={(e) => setSmsReply(e.target.value)}
                  placeholder={f.smsReplyPh}
                  aria-label={smsS.reply}
                  disabled={!smsSent}
                  maxLength={24}
                  className="font-code border-2 border-ink bg-card min-h-11 h-11 flex-1"
                />
                <Button
                  className="btn-hard bg-primary text-primary-foreground min-h-11 font-semibold"
                  onClick={checkSms}
                  disabled={!smsSent || !correctLetter || smsReply.trim() === ""}
                >
                  <Check className="h-4 w-4" aria-hidden /> {f.smsCheck}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ============ 3 — parent report ============ */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4" aria-hidden /> {f.parentTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{f.parentSubtitle}</p>
          <Button
            className="btn-hard bg-primary text-primary-foreground min-h-11 font-semibold"
            onClick={makeParentReport}
          >
            <MessageSquare className="h-4 w-4" aria-hidden /> {f.parentGenerate}
          </Button>

          {parentText && (
            <>
              <div className="rounded-lg border-2 border-ink bg-paper-deep p-4">
                <p className="text-base leading-relaxed font-semibold text-ink">
                  {parentText}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {/* WhatsApp — opens the share sheet with the card text */}
                <a
                  href={whatsappUrl(parentText)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-hard rounded-lg min-h-11 px-4 font-semibold bg-success text-white inline-flex items-center justify-center gap-2"
                >
                  <Send className="h-4 w-4" aria-hidden /> {f.whatsapp}
                </a>
                {/* Telegram — copy-to-clipboard path */}
                <Button
                  variant="outline"
                  className="btn-hard bg-card min-h-11 font-semibold"
                  onClick={copyParentText}
                  aria-label={parentCopied ? pS.copied : f.telegram}
                >
                  {parentCopied ? (
                    <Check className="h-4 w-4" aria-hidden />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden />
                  )}
                  {parentCopied ? pS.copied : f.telegram}
                </Button>
              </div>
            </>
          )}

          <p className="text-xs text-ink-soft">{pS.privacy}</p>
        </CardContent>
      </Card>
    </div>
  );
}
