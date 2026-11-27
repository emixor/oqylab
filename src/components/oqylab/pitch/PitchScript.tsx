"use client";

// ============================================================
// PitchScript (W13) — the 3:00 speech script for the recorded
// video pitch. Opened from the PitchTab toolbar. Structure:
// timed beats, "what's on screen" cues, spoken lines, stage
// directions, and the WiFi-OFF surprise moment highlighted in
// coral. Includes a pre-recording checklist (offline badge,
// ?demo=offline session, rehearsed WiFi gesture).
// Script language: Russian (the recording language); slide
// references stay bilingual because the deck follows profile.
// Numbers are only quoted from measured data (size.json,
// sim.json, qa.json) — 68 KB gzip, 0.426 vs 1.126 MAE, 14/14.
// ============================================================

import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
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
  title: string;
  screen: string;
  say: string;
  note?: string;
  /** the WiFi-OFF surprise beat — coral styling + icon */
  surprise?: boolean;
};

const BEATS: Beat[] = [
  {
    time: "0:00–0:15",
    title: "Хук и представление",
    screen: "Слайд 1 — титул, штамп «ДӘЛЕЛДЕНДІ», QR",
    say: "Салам! Мы — команда The Valkyries: Эмир из Шымкента, Алихан и Мардан из Астаны. Наш проект — OqyLab: тренажёр функционального чтения для 7–9 классов, который полностью работает без интернета.",
    note: "Энергично, улыбка. Штамп печатается со звуком — это наш принцип: сначала докажи, потом ответь.",
  },
  {
    time: "0:15–0:40",
    title: "Проблема",
    screen: "Слайд 2 — пять карточек-фактов с источниками",
    say: "Только тридцать шесть процентов пятнадцатилетних в Казахстане достигают базового уровня чтения по PISA — вдвое меньше среднего по ОЭСР. В пятистах четырёх школах страны скорость ниже шестнадцати мегабит. А обычный тест не отличает «понял» от «угадал»: шанс угадать — двадцать пять процентов, а оценка в журнале — та же.",
    note: "Карточки влетают по одной синхронно с текстом.",
  },
  {
    time: "0:40–1:05",
    title: "Решение",
    screen: "Слайд 4 — машина доказательств, 3 шага + исходы",
    say: "Наш принцип: сначала докажи — потом ответь. Три шага: найди в тексте доказательство, дай ответ, объясни, почему. Ответ без доказательства не засчитывается полностью, а ошибка не раскрывает правильный вариант — она запускает цикл доказательства. И учитель это видит: карта класса, рейтинг ловушек, план урока на завтра.",
  },
  {
    time: "1:05–1:25",
    title: "ЖИВОЕ ДЕМО · путь ученика",
    screen: "Вкладка «Оқу» — запись экрана настоящего приложения",
    say: "Это настоящее приложение, не скриншоты. Ученик выделяет предложения-доказательства, отвечает, ошибается — неверный вариант отключается, машина просит доказать. Доказал — штамп «доказано».",
    note: "Гибкий блок: тайминг может плавать ±10 сек — здесь оставлено место под демо.",
  },
  {
    time: "1:25–1:40",
    title: "ЭЛЕМЕНТ НЕОЖИДАННОСТИ: Wi-Fi ВЫКЛЮЧЕН",
    screen: "Показываю в кадр статус Wi-Fi — он OFF, затем приложение продолжает работать",
    say: "А теперь — внимание. Смотрите на мой Wi-Fi… [пауза, показываю статус: ОТКЛЮЧЁН] …он выключен. А OqyLab работает: все тексты, все задачи, весь прогресс — офлайн. И это не обещание, а измерено: шестьдесят восемь килобайт в gzip.",
    note: "Отрепетировать жест заранее: шторка быстрых настроек → Wi-Fi крупно в кадр → пауза 1 сек → показать приложение. Ударение момента — на слове «выключен».",
    surprise: true,
  },
  {
    time: "1:40–1:55",
    title: "ЖИВОЕ ДЕМО · центр учителя",
    screen: "Вкладка «Мұғалімге» — карта класса, ловушки, план",
    say: "Кабинет учителя: тепловая карта класса по трём навыкам, главная ловушка и карточка «что делать завтра» — план урока и печатный лист одной кнопкой.",
  },
  {
    time: "1:55–2:20",
    title: "Технологии и качество",
    screen: "Слайды 8–9 — архитектура, безопасность, симуляция",
    say: "Технологии: PWA и Next.js, ИИ — только на сервере: подсказки, генератор текстов, слепая проверка качества. Имена детей никогда не уходят в ИИ. Симуляция пятисот учеников: наша модель оценивает навык в два и шесть десятых раза точнее обычного теста. Четырнадцать из четырнадцати пакетов контента проходят контроль.",
  },
  {
    time: "2:20–2:45",
    title: "Команда The Valkyries",
    screen: "Слайд 10 — три карточки команды",
    say: "Команда The Valkyries. Бахтбек Эмир из Шымкента — капитан и кодер, GitHub и LinkedIn — emixor. Далихан Алихан и Мырзахмет Мардан из Астаны — кодеры и дизайнеры.",
  },
  {
    time: "2:45–3:00",
    title: "Финал",
    screen: "QR на деплой крупно, финальный штамп",
    say: "Мы не читаем за ученика — мы учим его понимать. Сканируйте QR — тренажёр уже работает. OqyLab. Рахмет!",
    note: "Финальный кадр — штамп «ДӘЛЕЛДЕНДІ», 2 секунды.",
  },
];

const CHECKLIST: Array<{ kk: string; ru: string }> = [
  {
    kk: "Қосымшаны бір рет аш, «офлайнға дайын» белгісін күт (жасыл ұшақ)",
    ru: "Открыть приложение один раз, дождаться бейджа «готов к офлайну» (зелёный самолётик)",
  },
  {
    kk: "Демо-сессия ?demo=offline — желіден тәуелсіз ойналады",
    ru: "Демо-сессия ?demo=offline — проигрывается без зависимости от сети",
  },
  {
    kk: "Wi-Fi-ді өшіру қимылын жаттап ал (шторка → статус кадрға)",
    ru: "Отрепетировать жест выключения Wi-Fi (шторка → статус крупно в кадр)",
  },
  {
    kk: "Таймер 3:00, тыныштық, микрофон жақын",
    ru: "Таймер на 3:00, тишина, микрофон ближе к спикеру",
  },
  {
    kk: "Жасырын жоспар: бұзылса — ?static=1 статичный режим",
    ru: "Запасной план: если что-то пойдёт не так — статичный режим ?static=1",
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
            Órleu Hack 2026 · The Valkyries · {lang === "kk" ? "мәтін — орысша (жазба тілі)" : "текст — на русском (язык записи)"}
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
                  {i + 1}. {b.title}
                </span>
              </div>
              <p className="text-sm flex items-start gap-1.5 text-[color:var(--ink-soft)] mb-2">
                <MonitorPlay className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
                {b.screen}
              </p>
              <p className="flex items-start gap-1.5">
                <Quote className="h-4 w-4 mt-1 shrink-0 text-[color:var(--teal-ink)]" aria-hidden />
                <span>«{b.say}»</span>
              </p>
              {b.note && (
                <p className="hand-note text-sm mt-2 flex items-start gap-1.5 text-[color:var(--ink-faint)]">
                  <Eye className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
                  {b.note}
                </p>
              )}
            </div>
          ))}

          {/* pre-recording checklist */}
          <div className="rounded-xl border-2 border-dashed border-[color:var(--ink)] bg-secondary/10 p-4">
            <p className="font-bold flex items-center gap-2 mb-2">
              <Mic className="h-4 w-4" aria-hidden />
              {lang === "kk" ? "Жазу алдындағы тізім" : "Чек-лист перед записью"}
            </p>
            <ul className="space-y-1.5 text-sm">
              {CHECKLIST.map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-code font-bold text-[color:var(--teal-ink)]">✓</span>
                  {lang === "kk" ? c.kk : c.ru}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" aria-hidden />
            {lang === "kk"
              ? "Барлығы 9 бөлік · демо блогы икемді (±10 сек) · сандар өлшенген деректерден алынған"
              : "Всего 9 бит · демо-блок гибкий (±10 сек) · числа только из измеренных данных"}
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
