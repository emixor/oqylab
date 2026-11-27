"use client";
// SMS-Ойлан: daily micro-challenges for families without smartphones —
// grandma's button phone. A simulator (gateway integration is roadmap),
// "copy SMS" works offline. The hint never contains the answer.

import { useMemo, useState } from "react";
import { useTusin } from "@/lib/tusin/store";
import { t } from "@/lib/tusin/i18n";
import { packsForLang } from "@/lib/tusin/content/bank";
import type { ContentLang, SmsCard } from "@/lib/tusin/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Send, Copy, Smartphone } from "lucide-react";

interface Sms { from: "Ойлан" | "Бала"; text: string; time: string }

export function SmsSim() {
  const lang = useTusin((s) => s.lang);
  const d = t(lang);
  const { toast } = useToast();
  const [packId, setPackId] = useState("");
  const [messages, setMessages] = useState<Sms[]>([]);
  const [reply, setReply] = useState("");
  const [answered, setAnswered] = useState(false);

  const packs = useMemo(() => packsForLang((lang === "kk" ? "kk" : "ru") as ContentLang), [lang]);
  const pack = packs.find((p) => p.id === packId) ?? packs[0];
  const card: SmsCard | undefined = pack?.smsCard;

  function start() {
    if (!card) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages([
      { from: "Ойлан", text: card.slice, time: now },
      { from: "Ойлан", text: card.question, time: now },
    ]);
    setAnswered(false);
    setReply("");
  }

  function send() {
    if (!card || !reply.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const digit = reply.trim().match(/[123]/)?.[0];
    const incoming: Sms[] = [{ from: "Бала", text: reply.trim(), time: now }];
    if (digit && Number(digit) === card.correct) {
      incoming.push({
        from: "Ойлан",
        text: lang === "kk" ? "Дұрыс! Ертең тағы бір сұрақ келеді." : "Верно! Завтра придёт ещё один вопрос.",
        time: now,
      });
    } else {
      // ladder-style hint — never the answer
      incoming.push({ from: "Ойлан", text: `${d.smsHint}: ${pack.tasks[0]?.ladder[0]?.text ?? ""}`, time: now });
    }
    setMessages((m) => [...m, ...incoming]);
    setReply("");
    setAnswered(true);
  }

  function copySms() {
    if (!card) return;
    const text = `Кому: +7 7XX XXX XXX\n1/3: ${card.slice}\n2/3: ${card.question}\n3/3: ${card.replyHint}`;
    navigator.clipboard?.writeText(text);
    toast({ description: d.copied });
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center">
        <h1 className="font-display font-bold text-2xl">{d.smsTitle}</h1>
        <p className="text-sm text-muted-foreground mt-1">{d.smsSub}</p>
      </div>

      <Select value={pack?.id ?? ""} onValueChange={(v) => { setPackId(v); setMessages([]); }}>
        <SelectTrigger aria-label={d.planText}><SelectValue /></SelectTrigger>
        <SelectContent>
          {packs.filter((p) => p.smsCard).map((p) => (
            <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* the button phone */}
      <Card className="border-2">
        <CardContent className="p-5">
          <div className="rounded-2xl border bg-neutral-900 text-neutral-100 p-3 shadow-inner">
            <div className="flex items-center justify-between text-[10px] text-neutral-400 px-1 pb-2">
              <span>{d.smsPhone}</span>
              <span className="flex items-center gap-1"><Smartphone className="h-3 w-3" /> 2G</span>
            </div>
            <div className="rounded-lg bg-neutral-50 text-neutral-900 h-80 overflow-y-auto scroll-ink p-3 space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-neutral-400 text-center">{d.smsInbox}</p>
              {messages.length === 0 ? (
                <p className="text-center text-xs text-neutral-400 pt-16">{d.smsPhone} · 0 SMS</p>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`max-w-[85%] rounded-xl px-3 py-2 text-[13px] leading-snug ${
                    m.from === "Бала" ? "ml-auto bg-seal text-white" : "bg-neutral-200"
                  }`}>
                    {m.text}
                    <span className="block text-[9px] opacity-60 mt-0.5 text-right">{m.time}</span>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2 pt-3">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder={messages.length === 0 ? "…" : d.smsReply}
                disabled={messages.length === 0}
                className="flex-1 rounded-lg bg-neutral-800 text-neutral-100 px-3 py-2 text-sm outline-none placeholder:text-neutral-500"
                aria-label={d.smsReply}
              />
              <button
                onClick={send}
                disabled={messages.length === 0 || !reply.trim() || answered}
                className="rounded-lg bg-seal text-white px-3 grid place-items-center"
                aria-label={d.smsSend}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 pt-2">
              {["1", "2", "3", "4", "5", "6"].map((n) => (
                <button
                  key={n}
                  onClick={() => setReply((r) => r + n)}
                  className="rounded bg-neutral-800 text-neutral-200 py-2 text-sm hover:bg-neutral-700"
                  aria-label={n}
                >{n}</button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button onClick={start} disabled={!card} className="gap-1 flex-1">
          <MessageSquare className="h-4 w-4" /> {d.smsInbox} →
        </Button>
        <Button variant="outline" onClick={copySms} disabled={!card} className="gap-1">
          <Copy className="h-4 w-4" /> {d.smsCopy}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        {lang === "kk" ? "Шын шлюз (Twilio / GSM) — жол картасында. Прототипте симулятор." : "Реальный шлюз (Twilio / GSM) — в роадмапе. В прототипе — симулятор."}
      </p>
    </div>
  );
}
