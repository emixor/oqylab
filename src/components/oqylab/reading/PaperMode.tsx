"use client";

// ============================================================
// PaperMode (W11) — the low-tech twin. From any pack: a student
// sheet with numbered sentences/rows, answer blanks «буква + №
// предложения-доказательства», class/date/name blanks, the
// 3-step instruction — and a separate teacher key page.
// Correct answers are REBALANCED across A–D in shuffled blocks
// of 4, so the key matches the sheet's own deterministic order
// (Izden + study.gg paper realism).
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { pickBi, tri, type Lang, type Pack, type Question } from "@/lib/oqylab/schema";
import { shuffleDeterministic } from "@/lib/oqylab/engine";
import { t } from "@/lib/oqylab/i18n";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { KeyRound, Printer, QrCode, X } from "lucide-react";

// A paper question: options in the sheet's own rebalanced order.
interface PaperQuestion {
  q: Question;
  letters: Array<{ letter: string; text: string; correct: boolean }>;
  evidenceHint: string;
}

function buildPaperQuestions(pack: Pack, lang: Lang): PaperQuestion[] {
  const choiceQs = pack.questions.filter(
    (q) => q.kind === "choice" || (q.kind === "check" && q.options)
  );
  const others = pack.questions.filter((q) => !choiceQs.includes(q));
  void others;

  const built: PaperQuestion[] = [];
  // rebalance in blocks of 4: within each block the correct option
  // lands on letters A, B, C, D in order (skipped when the option
  // count is too small to place safely)
  choiceQs.forEach((q, qi) => {
    const shuffled = shuffleDeterministic(q.options ?? [], `${pack.id}/${q.id}`);
    const targetLetter = qi % 4; // position index within its block-of-4
    const correctIdx = shuffled.findIndex((o) => o.id === q.correct);
    const canSwap =
      correctIdx >= 0 &&
      shuffled.length >= 2 &&
      targetLetter < shuffled.length &&
      targetLetter !== correctIdx;
    const arr = [...shuffled];
    if (canSwap) {
      // swap the correct option into the target position
      const tmp = arr[targetLetter];
      arr[targetLetter] = arr[correctIdx];
      arr[correctIdx] = tmp;
    }
    built.push({
      q,
      letters: arr.map((o, i) => ({
        letter: String.fromCharCode(65 + i),
        text: pickBi(o.text, lang),
        correct: o.id === q.correct,
      })),
      evidenceHint: "",
    });
  });

  // numeric / evidence / open questions keep natural order after choice
  for (const q of others) {
    built.push({ q, letters: [], evidenceHint: "" });
  }
  return built;
}

export function PaperMode({ pack, lang, onClose }: { pack: Pack; lang: Lang; onClose: () => void }) {
  const d = t(lang);
  const paper = useMemo(() => buildPaperQuestions(pack, lang), [pack, lang]);

  // v2.1 — QR pseudonym on the sheet (no name on any server; the QR carries
  // ONLY an anonymous sheet code — NEVER the answer key)
  const [sheetNo, setSheetNo] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const payload = `OLPAPER.${pack.id}.${sheetNo}`;
    QRCode.toDataURL(payload, {
      margin: 1,
      width: 160,
      errorCorrectionLevel: "L",
    })
      .then((url) => {
        if (alive) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pack.id, sheetNo]);

  // scoped printing: only the paper sheets print, not the app behind (W11)
  useEffect(() => {
    document.body.classList.add("printing-only");
    return () => document.body.classList.remove("printing-only");
  }, []);

  const numberedText = useMemo(() => {
    const lines: Array<{ id: string; text: string }> = [];
    for (const b of pack.blocks) {
      if (b.type === "prose") {
        for (const s of b.sentences) lines.push({ id: s.sid, text: pickBi(s.text, lang) });
      } else if (b.type === "table") {
        lines.push({ id: b.id, text: `— ${pickBi(b.title, lang)} —` });
        b.rows.forEach((r, ri) => {
          lines.push({
            id: r.rid,
            text: `${ri + 1}. ${r.cells.map((c) => c.text[lang]).join(" | ")}`,
          });
        });
      } else if (b.type === "list") {
        lines.push({ id: b.id, text: `— ${pickBi(b.title, lang)} —` });
        b.items.forEach((it, i) => lines.push({ id: it.iid, text: `${i + 1}. ${it.text[lang]}` }));
      } else {
        lines.push({
          id: b.id,
          text: `— ${b.title[lang]}: ${b.bars.map((g) => `${g.label[lang]} = ${g.value}`).join("; ")} —`,
        });
      }
    }
    return lines;
  }, [pack, lang]);

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto oqy-scroll">
      <div className="max-w-3xl mx-auto p-4 md:p-8 space-y-6 print-root">
        <div className="flex items-center justify-between no-print sticky top-0 bg-background/95 backdrop-blur py-2 z-10">
          <h1 className="font-bold text-lg">{d.teacher.printMiniSheet}: {pack.title[lang]}</h1>
          <div className="flex gap-2">
            <Button className="btn-hard bg-primary text-primary-foreground font-bold min-h-11" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" aria-hidden /> {d.common.print}
            </Button>
            <Button variant="outline" className="btn-hard bg-card min-h-11" onClick={onClose} aria-label={d.common.close}>
              <X className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>

        {/* student sheet */}
        <div className="print-page bg-card border-2 border-ink rounded-lg p-6 space-y-4">
          <div className="flex justify-between text-sm border-b-2 border-ink pb-2">
            <span>{tri(lang, "Сынып: ________", "Класс: ________", "Class: ________")}</span>
            <span>{tri(lang, "Күні: ________", "Дата: ________", "Date: ________")}</span>
            <span>{tri(lang, "Аты-жөні: ________", "Фамилия, имя: ________", "Full name: ________")}</span>
          </div>

          {/* v2.1 — QR pseudonym: anonymous sheet code, scannable by the teacher phone */}
          <div className="flex items-start justify-end gap-3">
            <div className="text-right text-xs text-ink-soft">
              <p className="font-bold flex items-center gap-1 justify-end">
                <QrCode className="h-4 w-4" aria-hidden />
                {tri(lang, "Бүркеншік код (QR)", "Псевдоним (QR)", "Pseudonym (QR)")}
              </p>
              <p>
                {tri(lang, "Атың парақта ғана — QR серверге аты жібермейді.", "Имя только на листе — QR не отправляет имя на сервер.", "Your name stays on the sheet — the QR never sends the name to a server.")}
              </p>
              <p className="mt-1 flex items-center gap-1 justify-end no-print">
                {tri(lang, "Парақ №:", "Лист №:", "Sheet No:")}
                <button
                  className="h-8 w-8 rounded-md border-2 border-ink bg-card btn-hard font-code"
                  onClick={() => setSheetNo(Math.max(1, sheetNo - 1))}
                  aria-label={tri(lang, "Алдыңғы парақ нөмірі", "Предыдущий номер листа", "Previous sheet number")}
                >
                  −
                </button>
                <span className="font-code font-bold w-6 inline-block">{sheetNo}</span>
                <button
                  className="h-8 w-8 rounded-md border-2 border-ink bg-card btn-hard font-code"
                  onClick={() => setSheetNo(Math.min(40, sheetNo + 1))}
                  aria-label={tri(lang, "Келесі парақ нөмірі", "Следующий номер листа", "Next sheet number")}
                >
                  +
                </button>
              </p>
            </div>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={tri(lang, "Парақтың QR коды", "QR-код листа", "QR code of the sheet")}
                className="w-24 h-24 border-2 border-ink rounded-md bg-white p-1"
              />
            ) : (
              <div className="w-24 h-24 border-2 border-dashed border-ink rounded-md" aria-hidden />
            )}
          </div>

          <h2 className="font-bold text-xl text-center">{pickBi(pack.title, lang)}</h2>

          <div className="text-sm bg-paper-deep/60 rounded-md p-3 space-y-1">
            <p className="font-bold">
              {tri(lang, "Үш қадам (мысалдың реті):", "Три шага (порядок выполнения):", "Three steps (order of tasks):")}
            </p>
            <p>
              1. {tri(lang, "Мәтінді оқы. Дәлел — сұраққа жауап беретін сөйлем(дер)дің нөмірін жаз.", "Прочитай текст. Запиши номер(а) предложения-доказательства, отвечающего на вопрос.", "Read the text. Write the number(s) of the sentence(s) that prove the answer.")}
            </p>
            <p>
              2. {tri(lang, "Жауап таңда (әріп).", "Выбери ответ (буква).", "Choose the answer (letter).")}
            </p>
            <p>
              3. {tri(lang, "Себебін көрсет — неге сол жауап.", "Укажи причину — почему этот ответ.", "Give the reason — why this answer.")}
            </p>
          </div>

          {/* numbered text */}
          <div className="text-read space-y-1">
            {numberedText.map((line) => (
              <p key={line.id} className={line.text.startsWith("—") ? "font-bold text-base mt-2" : ""}>
                {line.text.startsWith("—") ? line.text : <><span className="font-code text-xs text-ink-faint mr-1">{line.id.replace(/^s/, "")}.</span>{line.text}</>}
              </p>
            ))}
          </div>

          {/* questions with blanks */}
          <div className="space-y-4">
            {paper.map((pq, i) => (
              <div key={pq.q.id} className="border-t border-dashed border-ink pt-3">
                <p className="font-semibold">
                  {i + 1}. {pickBi(pq.q.prompt, lang)}
                  {pq.q.kind === "check" && pq.q.aiClaim && (
                    <span className="block text-sm mt-1 border-l-4 border-plum pl-2">
                      AI: {pickBi(pq.q.aiClaim, lang)}
                    </span>
                  )}
                </p>
                {pq.letters.length > 0 && (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1.5 text-sm">
                    {pq.letters.map((o) => (
                      <p key={o.letter}>
                        <span className="font-code font-bold">{o.letter})</span> {o.text}
                      </p>
                    ))}
                  </div>
                )}
                {pq.q.kind === "numeric" && (
                  <p className="text-sm mt-1">
                    {tri(lang, "Жауабы (сан): ____________", "Ответ (число): ____________", "Answer (number): ____________")}
                  </p>
                )}
                <div className="font-code text-sm mt-1.5 flex gap-6">
                  <span>
                    {tri(lang, "Жауап (әріп): ____", "Ответ (буква): ____", "Answer (letter): ____")}
                  </span>
                  <span>
                    {tri(lang, "Дәлел №: ____", "Доказательство №: ____", "Evidence No: ____")}
                  </span>
                  {pq.q.reason && (
                    <span>{tri(lang, "Себеп: ____", "Причина: ____", "Reason: ____")}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* teacher key — separate print page */}
        <div className="print-page bg-card border-2 border-dashed border-ink rounded-lg p-6 space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <KeyRound className="h-5 w-5" aria-hidden />
            {tri(lang, "МҰҒАЛІМ КІЛТІ", "КЛЮЧ УЧИТЕЛЯ", "TEACHER KEY")} — {pickBi(pack.title, lang)}
          </h2>
          <div className="text-sm space-y-1 font-code">
            {paper.map((pq, i) => {
              const correctLetter = pq.letters.find((o) => o.correct)?.letter ?? "—";
              const evidence = pq.q.acceptedEvidenceSets?.[0]?.join(", ") ?? "—";
              const reasonCorrect = pq.q.reason?.correct ?? "—";
              return (
                <p key={pq.q.id}>
                  {i + 1}. {tri(lang, "жауап", "ответ", "answer")}: {pq.letters.length ? correctLetter : pq.q.numeric ? `${pq.q.numeric.value} (±${pq.q.numeric.tolerance})` : "—"} ·{" "}
                  {tri(lang, "дәлел", "доказательство", "evidence")}: {evidence}
                  {pq.q.reason && ` · ${tri(lang, "себеп", "причина", "reason")}: ${reasonCorrect}`}
                </p>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {tri(lang,
              "Кіліт блоктарда теңгерілген (A–D әр блокта 1 рет). Оқушы парағын басып шығарғанда бұл бет бөлек жарылады.",
              "Ключ сбалансирован по блокам (A–D по одному в каждом блоке). При печати листа ученика эта страница выходит отдельно.",
              "The key is balanced across blocks (A–D once per block). When printing the student sheet, this page comes out separately.")}
          </p>
        </div>
      </div>
    </div>
  );
}
