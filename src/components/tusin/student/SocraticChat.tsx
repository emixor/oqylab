"use client";
// Online Socratic dialogue (optional): strict server prompt + client-side leak validator.
// Any model reply containing the answer is discarded and replaced by a ladder rung.
// If offline / no key — the button honestly says "ladder only".

import { useRef, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import type { Pack, Task } from "@/lib/tusin/types";
import { socraticReplyLeaks, offlineRefusal } from "@/lib/tusin/engine";
import { Button } from "@/components/ui/button";
import { Send, ShieldAlert } from "lucide-react";

interface Msg { role: "user" | "assistant"; text: string; leaked?: boolean }

export function SocraticChat({
  task, pack, disabled, onSolved,
}: { task: Task; pack: Pack; disabled: boolean; onSolved: () => void }) {
  const lang = useTusin((s) => s.lang);
  const d = t(lang);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const exchanges = useRef(0);

  async function send() {
    const text = input.trim();
    if (!text || busy || disabled) return;
    setInput("");
    const userMsg: Msg = { role: "user", text };
    setMsgs((m) => [...m, userMsg]);
    setBusy(true);
    exchanges.current += 1;
    try {
      const res = await fetch("/api/socratic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: pack.lang,
          messages: [...msgs, userMsg].slice(-8).map((m) => ({ role: m.role, content: m.text })),
          task: {
            prompt: task.prompt,
            sentences: pack.sentences,
            skill: task.skill,
            // NOTE: the correct answer is NEVER sent to the model either — the
            // server only knows the passage + question; validation of leaks is
            // done client-side against the local key.
          },
        }),
      });
      if (!res.ok) throw new Error("no socratic");
      const data = await res.json();
      const reply: string = data.reply ?? "";
      // Iron Law #1 — client-side leak validator
      if (!reply || socraticReplyLeaks(reply, task, pack.sentences)) {
        const rung = task.ladder[Math.min(exchanges.current, task.ladder.length - 1)]?.text ?? d.ladderDisclaimer;
        setMsgs((m) => [...m, { role: "assistant", text: rung, leaked: true }]);
      } else {
        setMsgs((m) => [...m, { role: "assistant", text: reply }]);
      }
    } catch {
      // offline / no key → honest deterministic refusal + guidance
      setMsgs((m) => [...m, { role: "assistant", text: offlineRefusal(text, lang) }]);
    } finally {
      setBusy(false);
      if (exchanges.current >= 4) {
        setMsgs((m) => [...m, {
          role: "assistant",
          text: pack.lang === "kk"
            ? "Төрт сұрақ-жауаптан кейін мәтінге қайта орал: енді дәлел сөйлемін өзің таңда."
            : "После четырёх вопросов вернись к тексту: теперь выбери предложение-доказательство сам.",
        }]);
      }
    }
  }

  return (
    <div className="rounded-xl border bg-background p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{d.chatTitle}</p>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground border rounded px-1.5 py-0.5">
          {disabled ? d.chatBlocked : d.chatOnlyLadder + " +"}
        </span>
      </div>
      {msgs.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {pack.lang === "kk"
            ? "Сұрақ қой — бірақ жауап сұрама. Мен тек бағыттаймын."
            : "Задай вопрос — но не проси ответ. Я только направляю."}
        </p>
      )}
      <div className="space-y-2 max-h-60 overflow-y-auto scroll-ink">
        {msgs.map((m, idx) => (
          <div key={idx} className={`text-sm rounded-lg px-3 py-2 ${m.role === "user" ? "bg-accent ml-8" : "bg-muted mr-8"}`}>
            {m.leaked && (
              <p className="flex items-center gap-1 text-[11px] text-destructive mb-1"><ShieldAlert className="h-3 w-3" /> {d.chatRefused}</p>
            )}
            {m.text}
          </div>
        ))}
        {busy && <p className="text-xs text-muted-foreground animate-pulse">…</p>}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={disabled ? d.chatBlocked : d.chatPlaceholder}
          disabled={disabled}
          className="flex-1 rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          aria-label={d.chatTitle}
        />
        <Button size="sm" onClick={send} disabled={disabled || busy || !input.trim()} aria-label={d.chatSend}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
