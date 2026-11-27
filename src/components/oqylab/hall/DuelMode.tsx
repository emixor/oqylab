"use client";

// ============================================================
// DuelMode — «Қатарлар дуэлі»: 4 votable questions on the
// projector. Each round the teacher keys every row's MAJORITY
// answer (a letter per row), then «Check»: +1 to a row whose
// majority was right. Only row numbers appear on screen —
// NEVER student names — and the final summary is non-toxic:
// both rows get a skill-mastery line, no «loser» wording,
// ties handled.
// ============================================================

import { useMemo, useState } from "react";
import type { Lang, Pack, Skill } from "@/lib/oqylab/schema";
import { HALL_STRINGS, duelQuestions, duelScore } from "@/lib/oqylab/hall";
import type { DuelRoundResult } from "@/lib/oqylab/hall";
import { t } from "@/lib/oqylab/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ChevronRight, RotateCcw, Swords, X } from "lucide-react";

const LETTERS = "ABCDEFGH".split("");

const SKILL_COLORS: Record<Skill, string> = {
  locate: "text-skill-locate",
  interpret: "text-skill-interpret",
  evaluate: "text-skill-evaluate",
};

/** One recorded round: each row's majority pick + correctness. */
interface RoundRec extends DuelRoundResult {
  qid: string;
  skill: Skill;
}

export function DuelMode({ pack, lang, onExit }: { pack: Pack; lang: Lang; onExit: () => void }) {
  const d = t(lang);
  const s = HALL_STRINGS[lang];

  // a duel round needs A–D options to key — keep only votable ones
  const qs = useMemo(
    () => duelQuestions(pack).filter((q) => (q.options?.length ?? 0) >= 2),
    [pack]
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const [row1Pick, setRow1Pick] = useState<number | null>(null);
  const [row2Pick, setRow2Pick] = useState<number | null>(null);
  const [results, setResults] = useState<RoundRec[]>([]);
  const [finished, setFinished] = useState(false);

  const score = duelScore(results);

  const resetAll = () => {
    setRoundIndex(0);
    setRow1Pick(null);
    setRow2Pick(null);
    setResults([]);
    setFinished(false);
  };

  // ---------- final screen: non-toxic summary ----------

  if (finished) {
    const winnerText =
      score.row1 > score.row2 ? s.winnerRow1 : score.row2 > score.row1 ? s.winnerRow2 : s.tie;
    return (
      <div className="space-y-4 pb-8">
        <Card>
          <CardContent className="pt-6 pb-6 px-4 text-center space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
              {s.duelTitle}
            </p>
            <p className="font-code font-bold text-5xl md:text-7xl leading-none">
              {score.row1} : {score.row2}
            </p>
            <p className="text-sm font-semibold text-ink-soft">
              {s.row1} · {s.row2}
            </p>
            <p className="text-2xl md:text-4xl font-bold text-success">{winnerText}</p>
          </CardContent>
        </Card>

        {/* the contested skills, round by round */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Swords className="h-4 w-4" aria-hidden />
              {s.skillContested}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {results.map((r, i) => (
              <div key={r.qid} className="flex items-center gap-2 flex-wrap">
                <span className="font-code text-xs text-ink-faint w-5">{i + 1}.</span>
                <span className={`font-bold text-sm md:text-base ${SKILL_COLORS[r.skill]}`}>
                  {d.reading.skills[r.skill]}
                </span>
                <span className="ml-auto flex gap-1.5">
                  <Badge
                    variant="outline"
                    className={`border-2 font-bold font-code ${
                      r.row1Correct ? "border-success text-success" : "border-coral text-coral"
                    }`}
                  >
                    {s.row1} {r.row1Correct ? "✓" : "✗"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`border-2 font-bold font-code ${
                      r.row2Correct ? "border-success text-success" : "border-coral text-coral"
                    }`}
                  >
                    {s.row2} {r.row2Correct ? "✓" : "✗"}
                  </Badge>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* skill-mastery for BOTH rows — no «loser» wording */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {([1, 2] as const).map((row) => {
            const taken = results.filter((r) => (row === 1 ? r.row1Correct : r.row2Correct)).length;
            return (
              <Card key={row}>
                <CardContent className="pt-4 pb-4 px-4">
                  <p className="font-bold">{row === 1 ? s.row1 : s.row2}</p>
                  <p className="font-code font-bold text-3xl mt-1">
                    {taken} / {results.length}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {results.map((r) => (
                      <Badge
                        key={r.qid}
                        variant="outline"
                        className={`border-2 font-bold font-code ${
                          (row === 1 ? r.row1Correct : r.row2Correct)
                            ? "border-success text-success"
                            : "border-coral text-coral"
                        }`}
                      >
                        {(row === 1 ? r.row1Correct : r.row2Correct) ? "✓" : "✗"}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11 font-semibold flex-1"
            onClick={onExit}
          >
            <X className="h-4 w-4 mr-1.5" aria-hidden />
            {s.exitDuel}
          </Button>
          <Button
            className="btn-hard bg-primary text-primary-foreground font-bold min-h-11 flex-1"
            onClick={resetAll}
          >
            <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden />
            {d.common.retry}
          </Button>
        </div>
      </div>
    );
  }

  // ---------- nothing votable in this pack — exit only ----------

  if (qs.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 pb-6 px-4 text-center space-y-3">
          <Swords className="h-8 w-8 mx-auto text-ink-faint" aria-hidden />
          <p className="text-sm text-ink-soft">{s.duelTitle}</p>
          <Button
            variant="outline"
            className="btn-hard bg-card min-h-11 font-semibold"
            onClick={onExit}
          >
            <X className="h-4 w-4 mr-1.5" aria-hidden />
            {s.exitDuel}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // ---------- one round ----------

  const q = qs[roundIndex];
  const opts = q.options ?? [];
  const correctIdx = opts.findIndex((o) => o.id === q.correct);
  const checked = results.length === roundIndex + 1;
  const rec = checked ? results[results.length - 1] : null;
  const canCheck = !checked && row1Pick !== null && row2Pick !== null;
  const isLast = roundIndex === qs.length - 1;
  // which row got it — only when exactly one row did
  const roundWinner =
    rec && rec.row1Correct !== rec.row2Correct
      ? rec.row1Correct
        ? s.winnerRow1
        : s.winnerRow2
      : null;

  const doCheck = () => {
    if (!canCheck || correctIdx < 0) return;
    setResults((rs) => [
      ...rs,
      {
        qid: q.id,
        skill: q.skill,
        row1Correct: row1Pick === correctIdx,
        row2Correct: row2Pick === correctIdx,
      },
    ]);
  };

  const nextRound = () => {
    if (isLast) {
      setFinished(true);
      return;
    }
    setRoundIndex(roundIndex + 1);
    setRow1Pick(null);
    setRow2Pick(null);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* top bar */}
      <Card>
        <CardContent className="pt-3 pb-3 px-4 flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="btn-hard bg-card min-h-11"
            onClick={onExit}
            aria-label={s.exitDuel}
          >
            <X className="h-4 w-4" aria-hidden />
          </Button>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold leading-tight flex items-center gap-2">
              <Swords className="h-4 w-4 text-coral" aria-hidden />
              {s.duelTitle}
            </h2>
            <p className="text-xs text-ink-faint font-code">
              {roundIndex + 1} / {qs.length}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* the round */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 flex-wrap">
            <span className="font-code">
              {roundIndex + 1} / {qs.length}
            </span>
            <span className={`text-xs font-bold ${SKILL_COLORS[q.skill]}`}>
              {d.reading.skills[q.skill]}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {q.kind === "check" && q.aiClaim && (
            <div className="rounded-lg border-2 border-plum/50 bg-plum/10 px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-wide text-plum">
                {d.reading.aiClaimLabel}
              </p>
              <p className="text-lg md:text-2xl font-semibold mt-1 leading-snug">
                «{q.aiClaim[lang]}»
              </p>
            </div>
          )}
          <p className="text-2xl md:text-4xl lg:text-5xl font-bold leading-snug">
            {q.prompt[lang]}
          </p>

          {/* options — giant; the correct one lights up only after Check */}
          <div className="grid gap-2 md:gap-3">
            {opts.map((o, i) => {
              const isCorrect = checked && i === correctIdx;
              const row1Here = checked && row1Pick === i;
              const row2Here = checked && row2Pick === i;
              return (
                <div
                  key={o.id}
                  className={`btn-hard rounded-xl border-2 px-4 py-3 md:py-4 flex items-start gap-3 md:gap-4 ${
                    isCorrect ? "border-success bg-success/15" : "border-ink bg-card"
                  }`}
                >
                  <span className="font-code font-bold text-xl md:text-3xl w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-lg bg-paper-deep flex items-center justify-center">
                    {LETTERS[i] ?? String(i + 1)}
                  </span>
                  <span className="text-lg md:text-2xl font-semibold leading-snug pt-1 flex-1 min-w-0">
                    {o.text[lang]}
                  </span>
                  {(row1Here || row2Here) && rec && (
                    <span className="flex flex-col gap-1 shrink-0">
                      {row1Here && (
                        <Badge
                          variant="outline"
                          className={`border-2 font-code font-bold ${
                            rec.row1Correct
                              ? "border-success text-success"
                              : "border-coral text-coral"
                          }`}
                        >
                          {s.row1}
                        </Badge>
                      )}
                      {row2Here && (
                        <Badge
                          variant="outline"
                          className={`border-2 font-code font-bold ${
                            rec.row2Correct
                              ? "border-success text-success"
                              : "border-coral text-coral"
                          }`}
                        >
                          {s.row2}
                        </Badge>
                      )}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* each row's MAJORITY answer, keyed by the teacher */}
          <div className="space-y-2">
            {([1, 2] as const).map((row) => {
              const pick = row === 1 ? row1Pick : row2Pick;
              const setPick = row === 1 ? setRow1Pick : setRow2Pick;
              const rowOk = rec ? (row === 1 ? rec.row1Correct : rec.row2Correct) : null;
              return (
                <div key={row} className="flex flex-wrap items-center gap-2">
                  <span className="w-24 shrink-0 font-bold text-sm md:text-base">
                    {row === 1 ? s.row1 : s.row2}
                  </span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={row === 1 ? s.row1 : s.row2}>
                    {opts.map((o, i) => (
                      <button
                        key={o.id}
                        type="button"
                        aria-pressed={pick === i}
                        disabled={checked}
                        onClick={() => setPick(pick === i ? null : i)}
                        className={`btn-hard rounded-lg border-2 border-ink min-h-11 min-w-11 px-3 font-code text-lg font-bold ${
                          pick === i ? "bg-primary text-primary-foreground" : "bg-card text-ink"
                        }`}
                      >
                        {LETTERS[i] ?? String(i + 1)}
                      </button>
                    ))}
                  </div>
                  {rowOk !== null && (
                    <Badge
                      variant="outline"
                      className={`border-2 font-bold font-code ${
                        rowOk ? "border-success text-success" : "border-coral text-coral"
                      }`}
                    >
                      {rowOk ? "✓" : "✗"}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>

          {/* check / next */}
          <div className="flex flex-wrap gap-2">
            {!checked ? (
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-12 text-base px-6"
                onClick={doCheck}
                disabled={!canCheck}
              >
                <Check className="h-5 w-5 mr-2" aria-hidden />
                {d.reading.check}
              </Button>
            ) : (
              <Button
                className="btn-hard bg-primary text-primary-foreground font-bold min-h-12 text-base px-6"
                onClick={nextRound}
              >
                {isLast ? d.common.done : s.nextQuestion}
                <ChevronRight className="h-5 w-5 ml-2" aria-hidden />
              </Button>
            )}
          </div>

          {/* per-round celebration — the skill both rows fought over */}
          {checked && rec && (
            <div className="rounded-lg border-2 border-secondary bg-secondary/10 px-4 py-4 text-center space-y-1">
              <p className="text-xs font-bold uppercase tracking-wide text-secondary">
                {s.skillContested}
              </p>
              <p className="text-xl md:text-3xl font-bold">{d.reading.skills[rec.skill]}</p>
              {roundWinner && (
                <p className="text-2xl md:text-4xl font-bold text-success">{roundWinner}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
