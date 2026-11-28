import type { Lang } from "./schema";

// ============================================================
// OqyLab «Дағдылар / Навыки» — GamesTab strings. Only the nav
// labels and the small bits the feature libs don't already
// cover (museum cards, word-train drill, debate pickers).
// Section bodies reuse each lib's own strings: TREE_STRINGS,
// BADGE_STRINGS, MAZE_STRINGS, DEBATE_STRINGS, RETELL_STRINGS,
// GLOSSARY_STRINGS — so wording stays single-sourced.
// Kazakh first, rural-first.
// ============================================================

export const GAMES_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    // nav
    navTree: "Білік ағашы",
    navBadges: "Марапаттар",
    navMuseum: "Қаңғыбас мұражайы",
    navTrain: "Сөз жаттығуы",
    navMaze: "Лабиринт",
    navDebate: "Пікірталас",
    navRetell: "30 секунд",
    title: "Дағдылар",
    subtitle: "прогресс — бұл жарыс емес",
    quietOn: "Тыныш режим: санақ жоқ, бәйге жоқ",
    quietOff: "Тыныш режим",
    // trap museum
    museumTitle: "Қаңғыбас мұражайы",
    museumSubtitle: "қате жауап → кейін дұрыс жауап → қақпан мұражайда",
    museumCaught: "ұсталды",
    museumLocked: "әлі ұсталмады",
    museumWhy: "неге жұмыс істейді",
    museumTip: "кеңес",
    // word train
    trainTitle: "Сөз жаттығуы",
    trainSubtitle: "сөзді мағынасымен жалға",
    trainRound: "раунд",
    trainCorrect: "дұрыс",
    trainWrong: "қате",
    trainBest: "рекорд",
    trainFinish: "ойын аяқталды",
    play: "Бастау",
    // shared pickers (debate + retell)
    pickPack: "Мәтін",
    pickQuestion: "Сұрақ",
    // debate extras
    debateNoReveal: "оппонент дұрыс жауапты ешқашан айтпайды",
    debateData: "кесте, тізім, диаграмма",
    debateWonLabel: "жеңіс",
    debateDefendedLabel: "қорғаныс",
    summaryTitle: "қорытынды",
  },
  ru: {
    // nav
    navTree: "Дерево навыков",
    navBadges: "Награды",
    navMuseum: "Музей ловушек",
    navTrain: "Тренировка слов",
    navMaze: "Лабиринт",
    navDebate: "Дебаты",
    navRetell: "30 секунд",
    title: "Навыки",
    subtitle: "прогресс — не соревнование",
    quietOn: "Тихий режим: без счёта и соревнований",
    quietOff: "Тихий режим",
    // trap museum
    museumTitle: "Музей ловушек",
    museumSubtitle: "неверный ответ → позже верный → ловушка в музее",
    museumCaught: "поймана",
    museumLocked: "ещё не поймана",
    museumWhy: "почему работает",
    museumTip: "совет",
    // word train
    trainTitle: "Тренировка слов",
    trainSubtitle: "соедини слово со смыслом",
    trainRound: "раунд",
    trainCorrect: "верно",
    trainWrong: "неверно",
    trainBest: "рекорд",
    trainFinish: "игра завершена",
    play: "Начать",
    // shared pickers (debate + retell)
    pickPack: "Текст",
    pickQuestion: "Вопрос",
    // debate extras
    debateNoReveal: "оппонент никогда не называет правильный ответ",
    debateData: "таблица, список, диаграмма",
    debateWonLabel: "побед",
    debateDefendedLabel: "возражений",
    summaryTitle: "итог",
  },
  en: {
    // nav
    navTree: "Skill tree",
    navBadges: "Badges",
    navMuseum: "Trap museum",
    navTrain: "Word training",
    navMaze: "Maze",
    navDebate: "Debate",
    navRetell: "30 seconds",
    title: "Skills",
    subtitle: "progress is not a race",
    quietOn: "Quiet mode: no scores, no competition",
    quietOff: "Quiet mode",
    // trap museum
    museumTitle: "Trap museum",
    museumSubtitle: "wrong answer → later the correct one → the trap is in the museum",
    museumCaught: "caught",
    museumLocked: "not caught yet",
    museumWhy: "why it works",
    museumTip: "tip",
    // word train
    trainTitle: "Word training",
    trainSubtitle: "connect the word to its meaning",
    trainRound: "round",
    trainCorrect: "correct",
    trainWrong: "wrong",
    trainBest: "best",
    trainFinish: "game over",
    play: "Start",
    // shared pickers (debate + retell)
    pickPack: "Text",
    pickQuestion: "Question",
    // debate extras
    debateNoReveal: "the opponent never says the correct answer",
    debateData: "table, list, chart",
    debateWonLabel: "wins",
    debateDefendedLabel: "defended",
    summaryTitle: "summary",
  },
};
