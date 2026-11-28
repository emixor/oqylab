"use client";

// ============================================================
// PitchScript (W13) — the 3:00 speech script for the recorded
// video pitch. Opened from the PitchTab toolbar. Structure:
// timed beats, "what's on screen" cues, spoken lines, stage
// directions, and the WiFi-OFF surprise moment highlighted in
// coral. Includes a pre-recording checklist (offline badge,
// ?demo=offline session, rehearsed WiFi gesture).
// Script language: Russian (the recording language) — kk/ru profiles
// read the Russian script; every beat also carries a full EN variant
// (titleEn/screenEn/sayEn/noteEn) so EN profiles read it natively.
// Slide references stay bilingual because the deck follows profile.
// Numbers are only quoted from measured data (size.json,
// sim.json, qa.json) — 68 KB gzip, 0.426 vs 1.126 MAE, 14/14.
// ============================================================

import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Clapperboard,
  Eye,
  Mic,
  MonitorPlay,
  Quote,
  Timer,
  WifiOff,
} from "lucide-react";

type Beat = {
  time: string;
  /** title/screen/say/note are the Russian recording script (kk/ru);
   *  the *En twins carry the full English variant for EN profiles. */
  title: string;
  titleEn: string;
  screen: string;
  screenEn: string;
  say: string;
  sayEn: string;
  note?: string;
  noteEn?: string;
  /** the WiFi-OFF surprise beat — coral styling + icon */
  surprise?: boolean;
};

const BEATS: Beat[] = [
  {
    time: "0:00–0:15",
    title: "Хук и представление",
    titleEn: "Hook and introduction",
    screen: "Слайд 1 — титул, штамп «ДӘЛЕЛДЕНДІ», QR",
    screenEn: "Slide 1 — title, the PROVED stamp, QR",
    say: "Салам! Мы — команда The Valkyries: Эмир из Шымкента, Алихан и Мардан из Астаны. Наш проект — OqyLab: тренажёр функционального чтения для 7–9 классов, который полностью работает без интернета.",
    sayEn:
      "Salam! We are team The Valkyries: Emir from Shymkent, Alikhan and Mardan from Astana. Our project is OqyLab: a functional-reading trainer for grades 7–9 that works entirely offline.",
    note: "Энергично, улыбка. Штамп печатается со звуком — это наш принцип: сначала докажи, потом ответь.",
    noteEn: "Energetic, with a smile. The stamp prints with a sound — it's our principle: prove it first, then answer.",
  },
  {
    time: "0:15–0:40",
    title: "Проблема",
    titleEn: "The problem",
    screen: "Слайд 2 — пять карточек-фактов с источниками",
    screenEn: "Slide 2 — five fact cards with sources",
    say: "Только тридцать шесть процентов пятнадцатилетних в Казахстане достигают базового уровня чтения по PISA — вдвое меньше среднего по ОЭСР. В пятистах четырёх школах страны скорость ниже шестнадцати мегабит. А обычный тест не отличает «понял» от «угадал»: шанс угадать — двадцать пять процентов, а оценка в журнале — та же.",
    sayEn:
      "Only thirty-six percent of fifteen-year-olds in Kazakhstan reach the baseline reading level in PISA — half the OECD average. In five hundred and four schools across the country the speed is below sixteen megabits. And a regular test cannot tell \"understood\" from \"guessed\": the chance of guessing is twenty-five percent, yet the grade in the journal is exactly the same.",
    note: "Карточки влетают по одной синхронно с текстом.",
    noteEn: "The cards fly in one at a time, in sync with the text.",
  },
  {
    time: "0:40–1:05",
    title: "Решение",
    titleEn: "The solution",
    screen: "Слайд 4 — машина доказательств, 3 шага + исходы",
    screenEn: "Slide 4 — the evidence machine, 3 steps + outcomes",
    say: "Наш принцип: сначала докажи — потом ответь. Три шага: найди в тексте доказательство, дай ответ, объясни, почему. Ответ без доказательства не засчитывается полностью, а ошибка не раскрывает правильный вариант — она запускает цикл доказательства. И учитель это видит: карта класса, рейтинг ловушек, план урока на завтра.",
    sayEn:
      "Our principle: prove it first — then answer. Three steps: find the evidence in the text, give your answer, explain why. An answer without evidence is not counted in full, and a mistake does not reveal the correct option — it starts the proof loop. And the teacher sees it all: the class map, the trap ranking, tomorrow's lesson plan.",
  },
  {
    time: "1:05–1:25",
    title: "ЖИВОЕ ДЕМО · путь ученика",
    titleEn: "LIVE DEMO · the student's path",
    screen: "Вкладка «Оқу» — запись экрана настоящего приложения",
    screenEn: "The \"Reading\" tab — a screen recording of the real app",
    say: "Это настоящее приложение, не скриншоты. Ученик выделяет предложения-доказательства, отвечает, ошибается — неверный вариант отключается, машина просит доказать. Доказал — штамп «доказано».",
    sayEn:
      "This is the real app, not screenshots. The student highlights the evidence sentences, answers, makes a mistake — the wrong option is disabled and the machine asks them to prove it. Proven — the \"PROVED\" stamp.",
    note: "Гибкий блок: тайминг может плавать ±10 сек — здесь оставлено место под демо.",
    noteEn: "Flexible block: the timing can drift ±10 sec — room is reserved here for the demo.",
  },
  {
    time: "1:25–1:40",
    title: "ЭЛЕМЕНТ НЕОЖИДАННОСТИ: Wi-Fi ВЫКЛЮЧЕН",
    titleEn: "THE SURPRISE: Wi-Fi IS OFF",
    screen: "Показываю в кадр статус Wi-Fi — он OFF, затем приложение продолжает работать",
    screenEn: "I show the Wi-Fi status to the camera — it's OFF, then the app keeps working",
    say: "А теперь — внимание. Смотрите на мой Wi-Fi… [пауза, показываю статус: ОТКЛЮЧЁН] …он выключен. А OqyLab работает: все тексты, все задачи, весь прогресс — офлайн. И это не обещание, а измерено: шестьдесят восемь килобайт в gzip.",
    sayEn:
      "And now — watch. Look at my Wi-Fi… [pause, showing the status: DISCONNECTED] …it's off. And OqyLab keeps working: every text, every task, all the progress — offline. And that is not a promise, it is measured: sixty-eight kilobytes in gzip.",
    note: "Отрепетировать жест заранее: шторка быстрых настроек → Wi-Fi крупно в кадр → пауза 1 сек → показать приложение. Ударение момента — на слове «выключен».",
    noteEn:
      "Rehearse the gesture in advance: quick-settings shade → Wi-Fi large in frame → a 1-second pause → show the app. The beat lands on the word \"off\".",
    surprise: true,
  },
  {
    time: "1:40–1:55",
    title: "ЖИВОЕ ДЕМО · центр учителя",
    titleEn: "LIVE DEMO · the teacher's center",
    screen: "Вкладка «Мұғалімге» — карта класса, ловушки, план",
    screenEn: "The \"For the teacher\" tab — class map, traps, lesson plan",
    say: "Кабинет учителя: тепловая карта класса по трём навыкам, главная ловушка и карточка «что делать завтра» — план урока и печатный лист одной кнопкой.",
    sayEn:
      "The teacher's room: a class heatmap across three skills, the top trap, and a \"what to do tomorrow\" card — the lesson plan and a printable sheet in one click.",
  },
  {
    time: "1:55–2:20",
    title: "Технологии и качество",
    titleEn: "Technology and quality",
    screen: "Слайды 8–9 — архитектура, безопасность, симуляция",
    screenEn: "Slides 8–9 — architecture, safety, simulation",
    say: "Технологии: PWA и Next.js, ИИ — только на сервере: подсказки, генератор текстов, слепая проверка качества. Имена детей никогда не уходят в ИИ. Симуляция пятисот учеников: наша модель оценивает навык в два и шесть десятых раза точнее обычного теста. Четырнадцать из четырнадцати пакетов контента проходят контроль.",
    sayEn:
      "The tech: PWA and Next.js, with AI only on the server: hints, the text generator, blind quality review. Children's names never reach the AI. A five-hundred-student simulation: our model measures the skill two point six times more accurately than a regular test. Fourteen out of fourteen content packs pass the check.",
  },
  {
    time: "2:20–2:45",
    title: "Команда The Valkyries",
    titleEn: "Team The Valkyries",
    screen: "Слайд 10 — три карточки команды",
    screenEn: "Slide 10 — three team cards",
    say: "Команда The Valkyries. Бахтбек Эмир из Шымкента — капитан и кодер, GitHub и LinkedIn — emixor. Далихан Алихан и Мырзахмет Мардан из Астаны — кодеры и дизайнеры.",
    sayEn:
      "Team The Valkyries. Bakhtbek Emir from Shymkent — captain & coder, GitHub and LinkedIn — emixor. Dalikhan Alikhan and Myrzakhmet Mardan from Astana — coders & designers.",
  },
  {
    time: "2:45–3:00",
    title: "Финал",
    titleEn: "Finale",
    screen: "QR на деплой крупно, финальный штамп",
    screenEn: "The deployment QR large, the final stamp",
    say: "Мы не читаем за ученика — мы учим его понимать. Сканируйте QR — тренажёр уже работает. OqyLab. Рахмет!",
    sayEn:
      "We don't read for the student — we teach them to understand. Scan the QR — the trainer already works. OqyLab. Rahmet!",
    note: "Финальный кадр — штамп «ДӘЛЕЛДЕНДІ», 2 секунды.",
    noteEn: "Final frame — the PROVED stamp, 2 seconds.",
  },
];

const CHECKLIST: Array<{ kk: string; ru: string; en: string }> = [
  {
    kk: "Қосымшаны бір рет аш, «офлайнға дайын» белгісін күт (жасыл ұшақ)",
    ru: "Открыть приложение один раз, дождаться бейджа «готов к офлайну» (зелёный самолётик)",
    en: "Open the app once and wait for the \"offline ready\" badge (green paper plane)",
  },
  {
    kk: "Демо-сессия ?demo=offline — желіден тәуелсіз ойналады",
    ru: "Демо-сессия ?demo=offline — проигрывается без зависимости от сети",
    en: "Demo session ?demo=offline — plays back with no network dependency",
  },
  {
    kk: "Wi-Fi-ді өшіру қимылын жаттап ал (шторка → статус кадрға)",
    ru: "Отрепетировать жест выключения Wi-Fi (шторка → статус крупно в кадр)",
    en: "Rehearse the Wi-Fi-off gesture (quick-settings shade → status large in frame)",
  },
  {
    kk: "Таймер 3:00, тыныштық, микрофон жақын",
    ru: "Таймер на 3:00, тишина, микрофон ближе к спикеру",
    en: "Timer at 3:00, quiet room, microphone close to the speaker",
  },
  {
    kk: "Жасырын жоспар: бұзылса — ?static=1 статичный режим",
    ru: "Запасной план: если что-то пойдёт не так — статичный режим ?static=1",
    en: "Backup plan: if anything goes wrong — static mode ?static=1",
  },
];

export function PitchScriptDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const lang: Lang = useOqyLab((s) => s.profile?.lang) ?? "kk";
  const d = t(lang);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Clapperboard className="h-6 w-6 text-primary" aria-hidden />
            {d.pitch.scriptTitle}
          </DialogTitle>
          <DialogDescription>
            Órleu Hack 2026 · The Valkyries · {tri(lang, "мәтін — орысша (жазба тілі)", "текст — на русском (язык записи)", "text — in English (recording language)")}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto oqy-scroll pr-1 space-y-3">
          {BEATS.map((b, i) => (
            <div
              key={b.time}
              className={`rounded-xl border-2 p-4 ${
                b.surprise
                  ? "border-[color:var(--coral)] bg-[color:var(--coral)]/10 shadow-[4px_4px_0_var(--coral)]"
                  : "border-[color:var(--ink)] bg-card shadow-[4px_4px_0_var(--ink)]"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1 font-code text-sm font-bold ${
                    b.surprise
                      ? "border-[color:var(--coral)] text-[color:var(--coral)]"
                      : "border-[color:var(--ink)] bg-marker-soft"
                  }`}
                >
                  {b.surprise && <WifiOff className="h-3.5 w-3.5" aria-hidden />}
                  {b.time}
                </span>
                <span className="font-bold">
                  {i + 1}. {tri(lang, b.title, b.title, b.titleEn)}
                </span>
              </div>
              <p className="text-sm flex items-start gap-1.5 text-[color:var(--ink-soft)] mb-2">
                <MonitorPlay className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
                {tri(lang, b.screen, b.screen, b.screenEn)}
              </p>
              <p className="flex items-start gap-1.5">
                <Quote className="h-4 w-4 mt-1 shrink-0 text-[color:var(--teal-ink)]" aria-hidden />
                <span>«{tri(lang, b.say, b.say, b.sayEn)}»</span>
              </p>
              {b.note && (
                <p className="hand-note text-sm mt-2 flex items-start gap-1.5 text-[color:var(--ink-faint)]">
                  <Eye className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
                  {tri(lang, b.note, b.note, b.noteEn)}
                </p>
              )}
            </div>
          ))}

          {/* pre-recording checklist */}
          <div className="rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-secondary/10 p-4">
            <p className="font-bold flex items-center gap-2 mb-2">
              <Mic className="h-4 w-4" aria-hidden />
              {tri(lang, "Жазу алдындағы тізім", "Чек-лист перед записью", "Pre-recording checklist")}
            </p>
            <ul className="space-y-1.5 text-sm">
              {CHECKLIST.map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-code font-bold text-[color:var(--teal-ink)]">✓</span>
                  {tri(lang, c.kk, c.ru, c.en)}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" aria-hidden />
            {tri(lang, "Барлығы 9 бөлік · демо блогы икемді (±10 сек) · сандар өлшенген деректерден алынған", "Всего 9 бит · демо-блок гибкий (±10 сек) · числа только из измеренных данных", "9 beats in total · the demo block is flexible (±10 sec) · numbers come only from measured data")}
          </p>
        </div>

        <DialogFooter>
          <Button className="btn-hard w-full font-bold" onClick={() => onOpenChange(false)}>
            {d.common.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
