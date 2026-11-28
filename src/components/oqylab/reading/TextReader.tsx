"use client";

// ============================================================
// TextReader — renders pack blocks (prose / table / list / chart)
// where EVERY evidence unit is tappable + keyboard-toggleable:
//   prose sentences (sid) · table rows (rid) & cells (cid)
//   list items (iid) · chart bars (bid)
// Marker-sweep highlight on selection; green/red verdict states
// after checks; soft highlight for hint-3 evidence reveal.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { pickBi, tri, type Block, type Lang, type Pack } from "@/lib/oqylab/schema";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Volume2, Square, BookOpen, X } from "lucide-react";
import { smartSentence, SMART_STRINGS, type SmartLevel } from "@/lib/oqylab/smartread";
import { findGloss, GLOSSARY_STRINGS, type GlossEntry } from "@/lib/oqylab/glossary";
import { useOqyX } from "@/lib/oqylab/xstore";

export interface TextReaderProps {
  pack: Pack;
  lang: Lang;
  selected: string[];
  onToggle?: (unitId: string) => void;
  revealEvidence?: string[] | null; // hint-3: soft highlight (task flagged «с помощью»)
  correctIds?: string[] | null; // green after proven
  wrongIds?: string[] | null; // red after wrong evidence check
  disabled?: boolean;
  /** v2.1 — SmartRead complexity (1 basic / 2 standard / 3 advanced); default 2 */
  smartLevel?: SmartLevel;
  /** v2.1 — dictionary mode: tappable words inside prose sentences */
  dictMode?: boolean;
}

function unitState(
  id: string,
  selected: string[],
  reveal: Set<string>,
  correct: Set<string>,
  wrong: Set<string>
): "selected" | "reveal" | "correct" | "wrong" | null {
  if (selected.includes(id)) return "selected";
  if (correct.has(id)) return "correct";
  if (wrong.has(id)) return "wrong";
  if (reveal.has(id)) return "reveal";
  return null;
}

const stateClasses: Record<string, string> = {
  selected: "marker-static cursor-pointer",
  reveal: "bg-marker-soft rounded-sm cursor-pointer",
  correct: "bg-success/20 border-b-2 border-success cursor-pointer",
  wrong: "bg-coral/15 border-b-2 border-coral line-through decoration-coral/60 cursor-pointer",
};

export function TextReader({ pack, lang, selected, onToggle, revealEvidence, correctIds, wrongIds, disabled, smartLevel = 2, dictMode = false }: TextReaderProps) {
  const reveal = useMemo(() => new Set(revealEvidence ?? []), [revealEvidence]);
  const correct = useMemo(() => new Set(correctIds ?? []), [correctIds]);
  const wrong = useMemo(() => new Set(wrongIds ?? []), [wrongIds]);

  const handle = (id: string) => {
    if (disabled || !onToggle) return;
    onToggle(id);
  };

  const toggleProps = (id: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": selected.includes(id),
    onClick: () => handle(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handle(id);
      }
    },
  });

  return (
    <div className="space-y-5">
      {pack.blocks.map((block) => (
        <BlockView
          key={block.id}
          block={block}
          lang={lang}
          selected={selected}
          toggleProps={toggleProps}
          reveal={reveal}
          correct={correct}
          wrong={wrong}
          smartLevel={smartLevel}
          dictMode={dictMode}
        />
      ))}
    </div>
  );
}

function BlockView({
  block,
  lang,
  selected,
  toggleProps,
  reveal,
  correct,
  wrong,
  smartLevel,
  dictMode,
}: {
  block: Block;
  lang: Lang;
  selected: string[];
  toggleProps: (id: string) => {
    role: "button";
    tabIndex: number;
    "aria-pressed": boolean;
    onClick: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
  };
  reveal: Set<string>;
  correct: Set<string>;
  wrong: Set<string>;
  smartLevel: SmartLevel;
  dictMode: boolean;
}) {
  if (block.type === "prose") {
    return (
      <div className="relative">
        {block.title && (
          <h3 className="text-read font-bold mb-2">{pickBi(block.title, lang)}</h3>
        )}
        <div className="ruled-paper ruled-margin relative pl-6 md:pl-10 pr-2 py-2 rounded-md">
          <p className="text-read">
            {block.sentences.map((s, i) => {
              const st = unitState(s.sid, selected, reveal, correct, wrong);
              const raw = pickBi(s.text, lang);
              const text =
                smartLevel === 1 ? smartSentence(raw, lang, 1) : raw;
              return (
                <span key={s.sid}>
                  <span
                    {...toggleProps(s.sid)}
                    className={`transition-colors ${st ? stateClasses[st] : "cursor-pointer hover:bg-marker-soft/60 rounded-sm"} px-0.5`}
                  >
                    {dictMode ? (
                      <WordsWithGloss text={text} lang={lang} />
                    ) : (
                      text
                    )}
                  </span>
                  {i < block.sentences.length - 1 ? " " : ""}
                </span>
              );
            })}
          </p>
        </div>
      </div>
    );
  }

  if (block.type === "table") {
    return (
      <figure className="space-y-1.5">
        <figcaption className="text-sm font-bold text-ink-soft">{block.title[lang]}</figcaption>
        <div className="overflow-x-auto oqy-scroll rounded-lg border-2 border-ink bg-card">
          <Table className="text-sm">
            <TableHeader>
              <TableRow className="bg-paper-deep/60 hover:bg-paper-deep/60">
                {block.columns.map((c) => (
                  <TableHead key={c.key} className="font-bold text-ink whitespace-nowrap">
                    {c.label[lang]}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {block.rows.map((row) => {
                const rowSelected = selected.includes(row.rid);
                const rowState = unitState(row.rid, selected, reveal, correct, wrong);
                const anyCellSelected = row.cells.some((c) => selected.includes(c.cid));
                return (
                  <TableRow
                    key={row.rid}
                    {...toggleProps(row.rid)}
                    className={`${rowState ? stateClasses[rowState] : anyCellSelected ? "" : "cursor-pointer hover:bg-marker-soft/40"} border-b border-border last:border-0`}
                  >
                    {row.cells.map((cell) => {
                      const cState = unitState(cell.cid, selected, reveal, correct, wrong);
                      return (
                        <TableCell
                          key={cell.cid}
                          className={`${cState ? stateClasses[cState] : "cursor-pointer"} whitespace-nowrap`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleProps(cell.cid).onClick();
                          }}
                        >
                          {cell.text[lang]}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </figure>
    );
  }

  if (block.type === "list") {
    return (
      <figure className="space-y-1.5">
        <figcaption className="text-sm font-bold text-ink-soft">{block.title[lang]}</figcaption>
        <ul className="ruled-paper relative rounded-md border-2 border-ink bg-card py-2 pr-3 pl-9 space-y-1">
          {block.items.map((item, i) => {
            const st = unitState(item.iid, selected, reveal, correct, wrong);
            return (
              <li key={item.iid} {...toggleProps(item.iid)} className={`text-read list-none flex gap-2 items-start rounded-sm ${st ? stateClasses[st] : "cursor-pointer hover:bg-marker-soft/60"}`}>
                <span className="font-code text-xs text-ink-faint mt-1.5 select-none" aria-hidden>
                  {i + 1}.
                </span>
                <span>{item.text[lang]}</span>
              </li>
            );
          })}
        </ul>
      </figure>
    );
  }

  // chart
  const maxV = Math.max(...block.bars.map((b) => b.value));
  return (
    <figure className="space-y-1.5">
      <figcaption className="text-sm font-bold text-ink-soft">
        {block.title[lang]}
        {block.unit && <span className="ml-1 font-normal text-ink-faint">({block.unit[lang]})</span>}
      </figcaption>
      <div className="rounded-lg border-2 border-ink bg-card p-3">
        <div className="flex items-end gap-2 md:gap-3 justify-around" style={{ minHeight: 150 }}>
          {block.bars.map((bar) => {
            const st = unitState(bar.bid, selected, reveal, correct, wrong);
            const h = Math.max(4, Math.round((bar.value / maxV) * 110));
            return (
              <div key={bar.bid} className="flex flex-col items-center gap-1" style={{ width: 64 }}>
                <span className="font-code text-xs font-semibold">{bar.value}</span>
                <div
                  {...toggleProps(bar.bid)}
                  className={`w-full rounded-t-md border-2 border-ink transition-all ${
                    st === "selected"
                      ? "bg-marker"
                      : st === "correct"
                        ? "bg-success/70"
                        : st === "wrong"
                          ? "bg-coral/50"
                          : st === "reveal"
                            ? "bg-marker-soft"
                            : "bg-paper-deep hover:bg-marker-soft/60"
                  }`}
                  style={{ height: h }}
                  title={`${bar.label[lang]}: ${bar.value}`}
                />
                <span className="text-[10px] leading-tight text-center text-ink-soft min-h-[24px] flex items-center">
                  {bar.label[lang]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
}

// ---------- v2.1: dictionary words inside a sentence ----------

function WordsWithGloss({ text, lang }: { text: string; lang: Lang }) {
  const tapWord = useOqyX((s) => s.tapWord);
  const [gloss, setGloss] = useState<{ word: string; entry: GlossEntry } | null>(null);
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((w, i) =>
        /[\p{L}]/u.test(w) ? (
          <span
            key={i}
            className="cursor-help underline decoration-dotted decoration-ink-faint underline-offset-4 hover:bg-marker-soft rounded-sm"
            onClick={(e) => {
              e.stopPropagation();
              const found = findGloss(w);
              tapWord(w, lang);
              if (found) setGloss({ word: w, entry: found });
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                const found = findGloss(w);
                tapWord(w, lang);
                if (found) setGloss({ word: w, entry: found });
              }
            }}
          >
            {w}
          </span>
        ) : (
          <span key={i}>{w}</span>
        )
      )}
      {gloss && (
        <span
          className="block mt-2 rounded-lg border-2 border-ink bg-paper-deep p-3 text-sm"
          role="note"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="flex items-center gap-2 font-bold">
            <BookOpen className="h-4 w-4" aria-hidden />
            {gloss.entry[lang].word}
            <button
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-md border-2 border-ink bg-card btn-hard"
              onClick={() => setGloss(null)}
              aria-label={GLOSSARY_STRINGS[lang].close}
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
          <span className="mt-1 block">{gloss.entry[lang].gloss}</span>
          <span className="mt-1 block italic text-ink-soft">
            {GLOSSARY_STRINGS[lang].example}: {gloss.entry[lang].example}
          </span>
        </span>
      )}
    </>
  );
}

// ---------- TTS read-aloud (kk/ru) ----------

export function ReadAloud({ pack, lang, labelPlay, labelStop }: { pack: Pack; lang: Lang; labelPlay: string; labelStop: string }) {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const ref = useRef(false);

  useEffect(() => {
    ref.current = speaking;
  }, [speaking]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!supported) return null;

  const text = pack.blocks
    .map((b) => {
      if (b.type === "prose") return b.sentences.map((s) => s.text[lang]).join(" ");
      if (b.type === "table")
        return `${b.title[lang]}. ` + b.rows.map((r) => r.cells.map((c) => c.text[lang]).join(", ")).join(". ");
      if (b.type === "list")
        return `${b.title[lang]}. ` + b.items.map((i, ix) => `${ix + 1}. ${i.text[lang]}`).join(". ");
      return `${b.title[lang]}. ` + b.bars.map((g) => `${g.label[lang]} ${g.value}`).join(". ");
    })
    .join(" ");

  const play = () => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = tri(lang, "kk-KZ", "ru-RU", "en-US");
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      className="btn-hard bg-card min-h-11"
      onClick={() => {
        if (speaking) {
          window.speechSynthesis.cancel();
          setSpeaking(false);
        } else {
          play();
        }
      }}
      aria-label={speaking ? labelStop : labelPlay}
    >
      {speaking ? <Square className="h-4 w-4 mr-1.5" aria-hidden /> : <Volume2 className="h-4 w-4 mr-1.5" aria-hidden />}
      {speaking ? labelStop : labelPlay}
    </Button>
  );
}
