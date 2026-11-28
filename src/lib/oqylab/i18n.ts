import type { Lang } from "./schema";

// ============================================================
// OqyLab chrome strings — Kazakh first (rural-first), Russian second.
// Content (texts/questions) is bilingual inside the packs themselves.
// ============================================================

export interface Strings {
  appName: string;
  tagline: string;
  langToggle: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  offlineReady: string;
  offlineNotReady: string;
  online: string;
  offline: string;
  tabs: {
    reading: string;
    clubs: string;
    quizzes: string;
    tutor: string;
    teacher: string;
    namelab: string;
    install: string;
    pitch: string;
    hall: string;
    family: string;
    games: string;
    district: string;
    jury: string;
  };
  manifesto: {
    kk: string;
    ru: string;
    en: string;
  };
  more: string;
  profile: {
    student: string;
    changeStudent: string;
    changeTitle: string;
    changeBody: string;
    changeYes: string;
    changeNo: string;
    yourCodeNote: string;
  };
  onboarding: {
    title: string;
    intro: string;
    name: string;
    namePh: string;
    grade: string;
    langQ: string;
    start: string;
    identityNote: string;
    yourCode: string;
  };
  reading: {
    libraryTitle: string;
    whyThis: string;
    whyThisEmpty: string;
    diagnostic: string;
    diagnosticBefore: string;
    diagnosticAfter: string;
    diagnosticDone: string;
    diagnosticCaution: string;
    growthTitle: string;
    before: string;
    after: string;
    startText: string;
    continueText: string;
    questionsLeft: string;
    skills: { locate: string; interpret: string; evaluate: string };
    phaseTrace: string;
    phaseAnswer: string;
    phaseReason: string;
    phaseProve: string;
    phaseDone: string;
    traceHint: string;
    notFound: string;
    check: string;
    confidenceQ: string;
    conf1: string;
    conf2: string;
    conf3: string;
    reasonQ: string;
    deferReason: string;
    antiLazyTitle: string;
    antiLazyBody: string;
    antiLazyOk: string;
    evCorrect: string;
    evMissing: string;
    evExtra: string;
    evWrong: string;
    understood: string;
    guessed: string;
    guessedProve: string;
    proved: string;
    foundWrong: string;
    notFoundDiag: string;
    wrongDisabled: string;
    trapWhy: string;
    hint: string;
    hintStep: string;
    revealEvidence: string;
    withHelp: string;
    nextQuestion: string;
    finishText: string;
    skipQ: string;
    skipNote: string;
    diagMode: string;
    resultTitle: string;
    outcomeFull: string;
    outcomeAlmost: string;
    outcomePartialGuess: string;
    outcomeEvidenceOnly: string;
    outcomeWrong: string;
    tracePoints: string;
    stampProved: string;
    perSkill: string;
    yourTraps: string;
    shareProgress: string;
    diagnoseProfile: string;
    aiClaimLabel: string;
    supported: string;
    contradicted: string;
    openAnswerPh: string;
    openAiCoaching: string;
    openRubric: string;
    numericPh: string;
    numericUnit: string;
    resumeTitle: string;
    resumeBody: string;
    resumeYes: string;
    resumeNo: string;
    demoOffline: string;
    demoOfflineBody: string;
    ttsPlay: string;
    ttsStop: string;
    aiNote: string;
    progress: string;
    packs: string;
    attemptsRecorded: string;
    aiChecked: string;
  };
  teacher: {
    title: string;
    sources: string;
    srcLocal: string;
    srcDemo: string;
    srcClass: string;
    srcScan: string;
    kpi: string;
    learners: string;
    answers: string;
    avgTheta: string;
    guessedShare: string;
    heat: string;
    heatLegend: string;
    guessedCol: string;
    confidentlyWrong: string;
    confidentlyWrongHint: string;
    noConfidentlyWrong: string;
    tomorrow: string;
    tomorrowGroups: string;
    noGroups: string;
    recTasks: string;
    trapRanking: string;
    trapExposure: string;
    trapFalls: string;
    whatTomorrow: string;
    whatTomorrowPlan: string;
    printMiniSheet: string;
    demoClass: string;
    demoFlag: string;
    csv: string;
    print: string;
    invite: string;
    classCode: string;
    createClass: string;
    className: string;
    teacherKey: string;
    teacherKeyOnce: string;
    teacherKeySaved: string;
    restoreBy: string;
    joinLink: string;
    joinFullLink: string;
    inviteQr: string;
    publishPacks: string;
    published: string;
    scan: string;
    scanCamera: string;
    scanPhoto: string;
    scanPaste: string;
    scanPastePh: string;
    addLearner: string;
    roster: string;
    insights: string;
    insightsRule: string;
    insightsAi: string;
    littleData: string;
    prePost: string;
    delta: string;
    studio: string;
    studioTitle: string;
    blindSolve: string;
    blindSolveOk: string;
    blindSolveFail: string;
    balance: string;
    lengthCue: string;
    qa: string;
  };
  clubs: {
    title: string;
    myClubs: string;
    createClub: string;
    clubName: string;
    clubBook: string;
    join: string;
    diary: string;
    diaryAdd: string;
    diaryTitle: string;
    minutes: string;
    streak: string;
    days: string;
    messages: string;
    send: string;
    write: string;
    savedLocal: string;
  };
  quizzes: {
    title: string;
    generate: string;
    topic: string;
    topicPh: string;
    count: string;
    start: string;
    myQuizzes: string;
    question: string;
    of: string;
    finish: string;
    yourScore: string;
    retry: string;
    aiBadge: string;
    bankBadge: string;
  };
  tutor: {
    title: string;
    intro: string;
    placeholder: string;
    send: string;
    chip1: string;
    chip2: string;
    chip3: string;
    bankReply: string;
    offlineMsg: string;
    capMsg: string;
    phase: string;
    phaseRetry: string;
    phaseProve: string;
    phaseDone: string;
  };
  agent: {
    modeCoach: string;
    modeAgent: string;
    agentIntro: string;
    placeholder: string;
    send: string;
    skills: string;
    role: string;
    roleStudent: string;
    roleTeacher: string;
    roleJudge: string;
    toolBadge: string;
    toolFail: string;
    actionsBadge: string;
    providerBadge: string;
    offlineMsg: string;
    capMsg: string;
    connections: string;
    providersTab: string;
    mcpTab: string;
    connectorsTab: string;
    skillsTab: string;
    usageTab: string;
    discover: string;
    discovering: string;
    discoveredNone: string;
    addProvider: string;
    kindLabel: string;
    baseUrlLabel: string;
    modelLabel: string;
    apiKeyLabel: string;
    priorityLabel: string;
    testBtn: string;
    testing: string;
    reachable: string;
    unreachable: string;
    modelsLabel: string;
    removeBtn: string;
    usageCalls: string;
    usageTokens: string;
    usageAvg: string;
    usageNone: string;
    addMcp: string;
    mcpUrlPh: string;
    mcpToken: string;
    toolsCount: string;
    refresh: string;
    addConnector: string;
    connectorUrlPh: string;
    connectorKey: string;
    authorize: string;
    connected: string;
    createSkill: string;
    skillTitlePh: string;
    skillPromptPh: string;
    starterPh: string;
    empty: string;
  };
  namelab: {
    title: string;
    intro: string;
    input: string;
    inputPh: string;
    research: string;
    meaning: string;
    famous: string;
    variants: string;
    stats: string;
    popularity: string;
    day: string;
    aiBadge: string;
    fallbackNote: string;
  };
  install: {
    title: string;
    android: string;
    androidSteps: string;
    ios: string;
    iosSteps: string;
    desktop: string;
    desktopSteps: string;
    offlineCheck: string;
    airplane: string;
    airplaneSteps: string;
    swState: string;
    sizeBudget: string;
    sizeNote: string;
  };
  pitch: {
    title: string;
    slide: string;
    of: string;
    fullscreen: string;
    allSlides: string;
    live: string;
    liveTeacher: string;
    startTour: string;
    stopTour: string;
    staticFallback: string;
    navHint: string;
    script: string;
    scriptTitle: string;
  };
  footer: {
    honesty: string;
    measured: string;
    version: string;
    case: string;
    waicy: string;
  };
  qr: {
    share: string;
    showQr: string;
    closeQr: string;
    parts: string;
    partOf: string;
    autoCycle: string;
    wakeLock: string;
    progressQr: string;
    sendQr: string;
    received: string;
    badPart: string;
    crcFail: string;
    ok: string;
    shortcode: string;
    shortcodePh: string;
    shortcodeBad: string;
    shortcodeOk: string;
    initials: string;
    shortcodeTab: string;
    shortcodeCopy: string;
    shortcodeCopied: string;
    shortcodeNote: string;
    iniLabel: string;
  };
  common: {
    cancel: string;
    close: string;
    save: string;
    delete: string;
    yes: string;
    no: string;
    loading: string;
    error: string;
    retry: string;
    copy: string;
    copied: string;
    print: string;
    back: string;
    next: string;
    done: string;
    demo: string;
    aiGenerated: string;
    teacherVerified: string;
    offline: string;
    never: string;
    syncNow: string;
    syncedAt: string;
    notSynced: string;
    joinClass: string;
    classJoined: string;
    classPh: string;
    name: string;
  };
}

const KK: Strings = {
  appName: "OqyLab",
  tagline: "Алдымен дәлелде → сосын жауап бер",
  langToggle: "Қазақша / Орысша",
  themeAuto: "Авто",
  themeLight: "Ашық",
  themeDark: "Қараңғы",
  offlineReady: "Офлайнға дайын",
  offlineNotReady: "Дайын емес",
  online: "Желідеміз",
  offline: "Офлайн",
  tabs: {
    reading: "Оқу",
    clubs: "Клубтар",
    quizzes: "Квизтер",
    tutor: "ИИ-репетитор",
    teacher: "Мұғалімге",
    namelab: "NameLab",
    install: "Орнату",
    pitch: "Питч",
    hall: "Зал",
    family: "Отбасы",
    games: "Дағдылар",
    district: "Аудан",
    jury: "Жюри",
  },
  manifesto: {
    kk: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    ru: "Мы не читаем за тебя. Мы учим тебя понимать.",
    en: "We do not read for you. We teach you to understand.",
  },
  more: "Тағы",
  profile: {
    student: "Оқушы",
    changeStudent: "Оқушыны ауыстыру",
    changeTitle: "Оқушыны ауыстыру керек пе?",
    changeBody:
      "Бұл телефонды басқа оқушы пайдаланатын болса, профильді ауыстырыңыз. Барлық прогрессті жаңа оқушы мұраламайды және көрмейді — қауіпсіз өшіріледі.",
    changeYes: "Иә, ауыстыру",
    changeNo: "Болды",
    yourCodeNote: "Бұл — сенің бүркеншік кодың. Атың еш жерге жіберілмейді.",
  },
  onboarding: {
    title: "OqyLab-қа қош келдің",
    intro:
      "Бұл — функциональды оқу сауаттылығын арттыратын тренажёр. Ереже қарапайым: жауап тек сен оны мәтінмен дәлелдегенде саналады.",
    name: "Атың (немесе бүркеншік атау)",
    namePh: "мысалы: Аяжан",
    grade: "Сынып",
    langQ: "Тіл",
    start: "Бастау",
    identityNote: "Бұл — сенің кодың. Атыңды жасыруға болады: жүйеде код арқылы көрінессің.",
    yourCode: "Сенің кодың:",
  },
  reading: {
    libraryTitle: "Мәтіндер кітапханасы",
    whyThis: "Неге осы мәтін?",
    whyThisEmpty: "Әзірге деректер жоқ — мәтіннен баста.",
    diagnostic: "Диагностика",
    diagnosticBefore: "Бастапқы тексеру (алдын ала)",
    diagnosticAfter: "Қайта тексеру (кейін)",
    diagnosticDone: "Өтті",
    diagnosticCaution:
      "Бір құрылғыдағы екі нұсқаны салыстыру — оқыту әсерінің дәлелі емес, тек өлшеу.",
    growthTitle: "Бұрын → қазір",
    before: "Бұрын",
    after: "Қазір",
    startText: "Мәтінді бастау",
    continueText: "Жалғастыру",
    questionsLeft: "сұрақ қалды",
    skills: {
      locate: "Ақпарат табу",
      interpret: "Мәнін түсіну",
      evaluate: "Бағалау",
    },
    phaseTrace: "Із · Дәлел",
    phaseAnswer: "Жауап",
    phaseReason: "Себеп",
    phaseProve: "Дәлелде",
    phaseDone: "Аяқталды",
    traceHint: "Дәлелді тап: сөйлемдерді, жолдарды немесе диаграмма бағандарын басып белгіле.",
    notFound: "Таба алмадым",
    check: "Тексеру",
    confidenceQ: "Қаншалықты сенімдісің?",
    conf1: "Болжап тұрмын",
    conf2: "Ойлаймын",
    conf3: "Сенімдімін",
    reasonQ: "Неге? Дұрыс себепті таңда — дәлелді аяқта.",
    deferReason: "Әзірге емес",
    antiLazyTitle: "Тым көп белгіленді",
    antiLazyBody:
      "Барлығын белгілесең — дәлел көрінбейді. Артығын алып таста. Бұл әрекет есепке түспейді (жаза да, ұпай да жоқ).",
    antiLazyOk: "Түсіндім",
    evCorrect: "Дәлел дұрыс таңдалды.",
    evMissing: "Дәлел жеткіліксіз: тағы бір үзінді қажет.",
    evExtra: "Артық: белгіленгенді алып таста.",
    evWrong: "Бұл үзінділер дәлел емес. Мәтінді қайта оқып, басқа жерден ізде.",
    understood: "Түсіндің! Жауап дұрыс, дәлел дұрыс.",
    guessed: "Нұсқа дұрыс. Енді нақты үзіндіні тап.",
    guessedProve: "Дәлел тап — сұраққа жауап беретін жерлерді белгіле.",
    proved: "Енді дәлелденді!",
    foundWrong: "Дәлірек қара: таңдаған нұсқа мәтінге қайшы келеді.",
    notFoundDiag: "Мәтінмен салыстыр: дәлел де, жауап та дұрыс емес. Төмендегі жолдамаға қара.",
    wrongDisabled: "Бұл нұсқа өшірілді.",
    trapWhy: "Неге бұл тұзақ жұмыс істейді:",
    hint: "Жолдама",
    hintStep: "Жолдама",
    revealEvidence: "Дәлелді көрсет",
    withHelp: "көмекпен",
    nextQuestion: "Келесі сұрақ",
    finishText: "Мәтінді аяқтау",
    skipQ: "Өткізіп жіберу",
    skipNote: "Өткізілген сұрақ есепке енбейді",
    diagMode: "Диагностика режимі: подсказка жоқ, жауап көрсетілмейді",
    resultTitle: "Нәтиже",
    outcomeFull: "Толық дәлел",
    outcomeAlmost: "Толыққа жақын",
    outcomePartialGuess: "Жауап дұрыс, дәлел жоқ",
    outcomeEvidenceOnly: "Дәлел дұрыс, жауап қате",
    outcomeWrong: "Қате",
    tracePoints: "із ұпайы",
    stampProved: "ДӘЛЕЛДЕНДІ",
    perSkill: "Дағдылар бойынша",
    yourTraps: "Сенің тұзақтарың",
    shareProgress: "QR арқылы бөлісу",
    diagnoseProfile: "Диагностика профилі",
    aiClaimLabel: "ЖИ/ИИ былай дейді:",
    supported: "Мәтін құпайды",
    contradicted: "Мәтінге қайшы",
    openAnswerPh: "Жауабыңды өз сөзіңмен жаз…",
    openAiCoaching: "ИИ-жаттықтырушы бағалайды…",
    openRubric: "Бағалау критерийлері (офлайн)",
    numericPh: "Санды енгіз…",
    numericUnit: "өлшем бірлігі",
    resumeTitle: "Жұмыс істеп тұрған сұрақ табылды",
    resumeBody: "Сұрақты ортасынан жалғастырасың ба?",
    resumeYes: "Жалғастыру",
    resumeNo: "Басынан бастау",
    demoOffline: "Офлайн-демо",
    demoOfflineBody:
      "Бұл — жазылған сессияның қайта ойнатылуы: қате жауап → тұзақ картасы → жолдама → дәлелдеу → мөр. Желіден тәуелсіз.",
    ttsPlay: "Дауыстап оқу",
    ttsStop: "Тоқтату",
    aiNote:
      "Телефонда генерациялаушы ИИ жоқ — бұл детерминирленген IRT-қозғалтқыш. ИИ сабаққа дейін және мұғалімде жұмыс істейді.",
    progress: "Прогресс",
    packs: "мәтін",
    attemptsRecorded: "жауап жазылды",
    aiChecked: "ИИ жасады · мұғалім тексерді",
  },
  teacher: {
    title: "Мұғалімнің командалық орталығы",
    sources: "Дерек көздері",
    srcLocal: "Осы құрылғы",
    srcDemo: "Демо-сынып",
    srcClass: "Сынып кодымен",
    srcScan: "Сканерленген",
    kpi: "Көрсеткіштер",
    learners: "Оқушылар",
    answers: "Жауаптар",
    avgTheta: "Орташа θ",
    guessedShare: "Дәлелсіз дұрыс",
    heat: "Ыстық картасы: оқушы × дағды",
    heatLegend: "жоқ / <50 / <75 / ≥75",
    guessedCol: "дәлелсіз дұрыс",
    confidentlyWrong: "Сенімді қателіктер",
    confidentlyWrongHint: "Бірінші кезекте түзету керек: оқушы «сенімдімін» деп, қате жауап берген.",
    noConfidentlyWrong: "Мұндай жағдай жоқ — жақсы!",
    tomorrow: "Ертеңгі топтар",
    tomorrowGroups: "Ең әлсіз дағды бойынша топтар",
    noGroups: "Деректер жеткіліксіз",
    recTasks: "Ұсынылатын тапсырмалар",
    trapRanking: "Тұзақтар рейтингі",
    trapExposure: "ұшырау",
    trapFalls: "құлау",
    whatTomorrow: "Ертең не істеу керек",
    whatTomorrowPlan: "10 минуттық сабақ жоспары",
    printMiniSheet: "Қағаз парағын басып шығару",
    demoClass: "Демо-сыныпты қосу",
    demoFlag: "демо",
    csv: "CSV жүктеу",
    print: "Басып шығару",
    invite: "Шақыру",
    classCode: "Сынып коды",
    createClass: "Сынып құру",
    className: "Сынып атауы",
    teacherKey: "Мұғалім кілті",
    teacherKeyOnce: "Кілт бір рет көрсетіледі — тек сенің браузеріңде сақталады, сілтемеде ешқашан болмайды.",
    teacherKeySaved: "Кілт осы браузерге сақталды",
    restoreBy: "Кілт арқылы қалпына келтіру",
    joinLink: "Кіру сілтемесі",
    joinFullLink: "Толық сілтеме",
    inviteQr: "Шақыру QR-і",
    publishPacks: "Мәтіндерді жариялау",
    published: "Жарияланған",
    scan: "Сканерлеу",
    scanCamera: "Камера (QR)",
    scanPhoto: "Фотосурет (QR)",
    scanPaste: "Кодты қолмен енгізу",
    scanPastePh: "мысалы: БҮРКІТ-7K2Q…",
    addLearner: "Оқушы қосу",
    roster: "Тізім",
    insights: "Апталық түсініктер",
    insightsRule: "Ереже негізіндегі қорытынды",
    insightsAi: "ИИ қорытындысы",
    littleData: "Деректер аз: дағдыға ≥3 жауап керек",
    prePost: "Диагностика: бұрын → қазір",
    delta: "өзгеріс",
    studio: "AI Studio",
    studioTitle: "Тапсырма жасау",
    blindSolve: "Соқыр шешу қақпасы",
    blindSolveOk: "Кілтсіз шешілді",
    blindSolveFail: "Сәйкессіздіктер табылды",
    balance: "Жауап позициялары теңгерілген",
    lengthCue: "Ұзындық-жауап тексеруі",
    qa: "Сапа қақпалары",
  },
  clubs: {
    title: "Оқу клубтары",
    myClubs: "Менің клубтарым",
    createClub: "Клуб құру",
    clubName: "Клуб атауы",
    clubBook: "Кітап",
    join: "Кіру",
    diary: "Оқу күнделігі",
    diaryAdd: "Жазба қосу",
    diaryTitle: "Не оқыдың?",
    minutes: "минут",
    streak: "Тізбекті күндер",
    days: "күн",
    messages: "Пікірлер",
    send: "Жіберу",
    write: "Жазыңыз…",
    savedLocal: "Осы құрылғыда сақталады",
  },
  quizzes: {
    title: "Квизтер",
    generate: "Квиз жасау (ИИ)",
    topic: "Тақырып",
    topicPh: "мысалы: Абай өлеңдері, жануарлар әлемі",
    count: "Сұрақ саны",
    start: "Бастау",
    myQuizzes: "Менің квизтерім",
    question: "Сұрақ",
    of: "/",
    finish: "Аяқтау",
    yourScore: "Нәтижең",
    retry: "Қайта ойнау",
    aiBadge: "ИИ жасады",
    bankBadge: "Банктен",
  },
  tutor: {
    title: "ИИ-репетитор (Сократ)",
    intro:
      "Сұрақ бер — бірақ есте сақта: репетитор жауапты айтпайды, жол салуға көмектеседі. 6 айналымнан кейін мәтінге қайтасың.",
    placeholder: "Сұрағыңды жаз…",
    send: "Жіберу",
    chip1: "Сұрақты түсінбедім",
    chip2: "Мәтіннің қай жерінен іздеймін?",
    chip3: "Жауабым неге қате?",
    bankReply: "банктен",
    offlineMsg:
      "Желі жоқ — офлайн жолдамалар банкі жұмыс істейді. Мәтіндегі «Жолдама» түймесін де қара.",
    capMsg: "Айналым шегіне жеттің: мәтінді қайта оқып шық, содан кейін жалғастыр.",
    phase: "Режим",
    phaseRetry: "Қайта оқу — жауапты айтпау",
    phaseProve: "Дәлел — қай жерде іздеу керек",
    phaseDone: "Толық түсіндіру — жауап бердіңнен кейін",
  },
  agent: {
    modeCoach: "Жаттықтырушы",
    modeAgent: "Агент",
    agentIntro:
      "Мен — агент-репетитор: веб-іздеу, калькулятор, MCP-серверлер, қосылымдар және ОқуЛаб сайтын басқару құралдарым бар. Сұрағыңды жаз немесе дағдыны таңда.",
    placeholder: "Агентке жаз…",
    send: "Жіберу",
    skills: "Дағдылар",
    role: "Рөл",
    roleStudent: "Оқушы",
    roleTeacher: "Мұғалім",
    roleJudge: "Жюри",
    toolBadge: "құрал",
    toolFail: "қате",
    actionsBadge: "әрекет орындалды",
    providerBadge: "жеткізуші",
    offlineMsg: "Желі жоқ — жергілікті құралдар ғана жұмыс істейді (ессептеуіш, мәтіндер).",
    capMsg: "Айналым шегіне жеттің — сұхбатты жаңарт.",
    connections: "Байланыстар",
    providersTab: "ЖИ жеткізушілер",
    mcpTab: "MCP серверлер",
    connectorsTab: "Қосылымдар",
    skillsTab: "Дағдылар",
    usageTab: "Пайдалану",
    discover: "Жергілікті серверлерді іздеу",
    discovering: "Ізделуде…",
    discoveredNone: "Жергілікті ЖИ сервері табылмады. Ollama / LM Studio қосыңыз.",
    addProvider: "Жеткізуші қосу",
    kindLabel: "Түрі",
    baseUrlLabel: "Негізгі URL",
    modelLabel: "Модель",
    apiKeyLabel: "API кілті",
    priorityLabel: "Басымдық",
    testBtn: "Тексеру",
    testing: "Тексерілуде…",
    reachable: "Қолжетімді",
    unreachable: "Қолжетімсіз",
    modelsLabel: "модельдер",
    removeBtn: "Өшіру",
    usageCalls: "шақыру",
    usageTokens: "токен",
    usageAvg: "орта жауап",
    usageNone: "Бүгін әзірше шақыру жоқ.",
    addMcp: "MCP сервер қосу",
    mcpUrlPh: "https://… (MCP сервер URL)",
    mcpToken: "Bearer токен (міндетті емес)",
    toolsCount: "құрал",
    refresh: "Жаңарту",
    addConnector: "Қосылым қосу",
    connectorUrlPh: "https://… API негізгі URL",
    connectorKey: "API кілті (қажет болса)",
    authorize: "Авторизациялау",
    connected: "Қосылды",
    createSkill: "Дағды жасау",
    skillTitlePh: "Дағды атауы",
    skillPromptPh: "Жүйелік нұсқау (репетиторға арналған рөл)",
    starterPh: "Бастапқы сұрақ (әр жолда біреу)",
    empty: "Бос",
  },
  namelab: {
    title: "NameLab — атау зертханасы",
    intro:
      "Атыңды зертте: мағынасы, танымал иелері, нұсқалары және статистикасы. Мәдениеттің мәтіндерінде өз атыңды табу — оқуға қосымша түрткі.",
    input: "Ат",
    inputPh: "мысалы: Абай, Айгерім, Темирлан",
    research: "Зерттеу",
    meaning: "Мағынасы",
    famous: "Танымал иелері",
    variants: "Нұсқалары",
    stats: "Статистика",
    popularity: "Танымалдық",
    day: "Ат күні",
    aiBadge: "ИИ толықтырады",
    fallbackNote: "Офлайн: банк деректерімен жұмыс істейді",
  },
  install: {
    title: "Орнату және офлайн",
    android: "Android (Chrome)",
    androidSteps:
      "1. Мәзір (⋮) → «Қосымшаны орнату» → «Орнату». 2. Басты экранда белгіше пайда болады. 3. Желі жоқ жерде ашылады.",
    ios: "iPhone / iPad (Safari)",
    iosSteps:
      "1. «Бөлісу» → «Үй экранына қосу». 2. Safari-де белгіше пайда болады. 3. Ұшақ режимінде де ашылады.",
    desktop: "Компьютер",
    desktopSteps: "Адрес жолағындағы орнату белгішесі → «Орнату».",
    offlineCheck: "Офлайн дайындығы",
    airplane: "Ұшақ режимінің тексеруі",
    airplaneSteps:
      "1. Осы бетті бір рет аш. 2. Ұшақ режимін қос. 3. Бетті жаңарт — тренажёр толық жұмыс істеуі керек.",
    swState: "Service Worker күйі",
    sizeBudget: "Өлшенген өлшем",
    sizeNote: "(gzip, құрастыру кезінде өлшенді)",
  },
  pitch: {
    title: "Питч — 10 слайд",
    slide: "Слайд",
    of: "/",
    fullscreen: "Толық экран",
    allSlides: "Барлық слайд (басып шығару)",
    live: "ТІКЕЛЕЙ ДЕМО: оқушы жолы",
    liveTeacher: "ТІКЕЛЕЙ ДЕМО: мұғалім орталығы",
    startTour: "Демо-саяхатты бастау",
    stopTour: "Демо-саяхатты тоқтату",
    staticFallback: "Скриншот-нұсқа",
    navHint: "← → колесо/свайп — навигация",
    script: "Сценарий (3 мин)",
    scriptTitle: "Питч-сценарий — 3:00 (видео жазба)",
  },
  footer: {
    honesty: "Адалдық: біз өлшенген сандарды ғана жариялаймыз",
    measured: "өлшем",
    version: "нұсқа",
    case: "Órleu Hack 2026 · Кейс 3: Образование: читать и понимать",
    waicy: "WAICY 2026 · AI Showcase Track",
  },
  qr: {
    share: "QR арқылы бөлісу",
    showQr: "QR көрсету",
    closeQr: "Жабу",
    parts: "бөлік",
    partOf: "Бөлік",
    autoCycle: "Экран 1,5 сек сайын ауысады",
    wakeLock: "Экран өшпейді",
    progressQr: "Прогресс QR",
    sendQr: "QR жіберу",
    received: "Қабылданды",
    badPart: "Бөлік дұрыс емес",
    crcFail: "Тексеру саны сәйкес емес — қайта сканерле",
    ok: "Дұрыс",
    shortcode: "Қысқа код (қолмен)",
    shortcodePh: "16 таңба",
    shortcodeBad: "Код қате: тексеру таңбасы сәйкес емес",
    shortcodeOk: "Код қабылданды",
    initials: "Бас әріптер",
    shortcodeTab: "Қысқа код",
    shortcodeCopy: "Кодты көшіру",
    shortcodeCopied: "Көшірілді",
    shortcodeNote:
      "QR сканері болмаса, осы 16 таңбалы кодты мұғалімге қолмен жазып бер. Бір әріп қате болса, код қабылданбайды — бұл қауіпсіздік үшін.",
    iniLabel: "инициалдар",
  },
  common: {
    cancel: "Болдырмау",
    close: "Жабу",
    save: "Сақтау",
    delete: "Өшіру",
    yes: "Иә",
    no: "Жоқ",
    loading: "Жүктелуде…",
    error: "Қате",
    retry: "Қайта",
    copy: "Көшіру",
    copied: "Көшірілді",
    print: "Басып шығару",
    back: "Артқа",
    next: "Келесі",
    done: "Дайын",
    demo: "демо",
    aiGenerated: "ИИ жасады",
    teacherVerified: "мұғалім теккерді",
    offline: "офлайн",
    never: "ешқашан",
    syncNow: "Қазір жіберу",
    syncedAt: "жіберілді",
    notSynced: "жіберілмеген",
    joinClass: "Сыныпқа қосылу",
    classJoined: "Сыныпқа қосылдың",
    classPh: "ABC-123",
    name: "Атауы",
  },
};

const RU: Strings = {
  appName: "OqyLab",
  tagline: "Сначала докажи — потом ответь",
  langToggle: "Қазақша / Орысша",
  themeAuto: "Авто",
  themeLight: "Светлая",
  themeDark: "Тёмная",
  offlineReady: "Готов к офлайну",
  offlineNotReady: "Не готов",
  online: "Онлайн",
  offline: "Офлайн",
  tabs: {
    reading: "Чтение",
    clubs: "Клубы",
    quizzes: "Квизы",
    tutor: "ИИ-репетитор",
    teacher: "Для учителя",
    namelab: "NameLab",
    install: "Установка",
    pitch: "Питч",
    hall: "Зал",
    family: "Семья",
    games: "Навыки",
    district: "Район",
    jury: "Жюри",
  },
  manifesto: {
    kk: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    ru: "Мы не читаем за тебя. Мы учим тебя понимать.",
    en: "We do not read for you. We teach you to understand.",
  },
  more: "Ещё",
  profile: {
    student: "Ученик",
    changeStudent: "Сменить ученика",
    changeTitle: "Сменить ученика?",
    changeBody:
      "Если этот телефон берёт другой ученик — смените профиль. Весь прогресс безопасно стирается: новый ученик ничего не наследует и не увидит.",
    changeYes: "Да, сменить",
    changeNo: "Отмена",
    yourCodeNote: "Это твой анонимный код. Имя никуда не отправляется.",
  },
  onboarding: {
    title: "Добро пожаловать в OqyLab",
    intro:
      "Тренажёр функциональной грамотности чтения. Правило простое: ответ засчитывается только тогда, когда ты можешь доказать его текстом.",
    name: "Имя (можно псевдоним)",
    namePh: "например: Аяжан",
    grade: "Класс",
    langQ: "Язык",
    start: "Начать",
    identityNote: "Это твой код. Имя можно скрыть: в системе ты виден по коду.",
    yourCode: "Твой код:",
  },
  reading: {
    libraryTitle: "Библиотека текстов",
    whyThis: "Почему этот текст?",
    whyThisEmpty: "Пока нет данных — начни с любого текста.",
    diagnostic: "Диагностика",
    diagnosticBefore: "Входная проверка (до)",
    diagnosticAfter: "Повторная проверка (после)",
    diagnosticDone: "Пройдена",
    diagnosticCaution:
      "Сравнение двух форм на одном устройстве — не доказательство эффекта обучения, только измерение.",
    growthTitle: "Было → стало",
    before: "Было",
    after: "Стало",
    startText: "Начать текст",
    continueText: "Продолжить",
    questionsLeft: "вопросов осталось",
    skills: {
      locate: "Поиск информации",
      interpret: "Понимание смысла",
      evaluate: "Оценка",
    },
    phaseTrace: "След · Доказательство",
    phaseAnswer: "Ответ",
    phaseReason: "Причина",
    phaseProve: "Докажи",
    phaseDone: "Завершено",
    traceHint: "Найди доказательство: отмечай предложения, строки таблиц или столбцы диаграммы.",
    notFound: "Не нашёл / Таба алмадым",
    check: "Проверить",
    confidenceQ: "Насколько ты уверен?",
    conf1: "Догадываюсь",
    conf2: "Думаю",
    conf3: "Уверен",
    reasonQ: "Почему? Выбери верную причину — это завершит доказательство.",
    deferReason: "Не сейчас",
    antiLazyTitle: "Отмечено слишком много",
    antiLazyBody:
      "Если выделить всё — доказательства не видно. Убери лишнее. Эта попытка не засчитывается (ни штрафа, ни очков).",
    antiLazyOk: "Понятно",
    evCorrect: "Фрагмент выбран верно.",
    evMissing: "Доказательств не хватает: нужно ещё одно предложение.",
    evExtra: "Лишнее: убери выделенное.",
    evWrong: "Эти фрагменты не доказательство. Перечитай текст и поищи в другом месте.",
    understood: "Понял! Ответ верный, доказательство верное.",
    guessed: "Вариант верный. Теперь найди точный фрагмент.",
    guessedProve: "Найди доказательство — отметь места текста, которые отвечают на вопрос.",
    proved: "Теперь доказано!",
    foundWrong: "Присмотрись: выбранный вариант противоречит тексту.",
    notFoundDiag: "Сравни с текстом: и доказательство, и ответ неверны. Посмотри подсказку ниже.",
    wrongDisabled: "Этот вариант отключён.",
    trapWhy: "Почему сработала эта ловушка:",
    hint: "Подсказка",
    hintStep: "Подсказка",
    revealEvidence: "Показать доказательство",
    withHelp: "с помощью",
    nextQuestion: "Следующий вопрос",
    finishText: "Завершить текст",
    skipQ: "Пропустить",
    skipNote: "Пропущенный вопрос не засчитывается",
    diagMode: "Режим диагностики: без подсказок и без показа ответа",
    resultTitle: "Результат",
    outcomeFull: "Полное доказательство",
    outcomeAlmost: "Почти полное",
    outcomePartialGuess: "Ответ верен, без доказательства",
    outcomeEvidenceOnly: "Доказательство верно, ответ неверен",
    outcomeWrong: "Неверно",
    tracePoints: "очков следа",
    stampProved: "ДОКАЗАНО",
    perSkill: "По навыкам",
    yourTraps: "Твои ловушки",
    shareProgress: "Поделиться по QR",
    diagnoseProfile: "Профиль исходов",
    aiClaimLabel: "ЖИ/ИИ утверждает:",
    supported: "Текст подтверждает",
    contradicted: "Противоречит тексту",
    openAnswerPh: "Напиши ответ своими словами…",
    openAiCoaching: "ИИ-тренер оценивает…",
    openRubric: "Критерии оценки (офлайн)",
    numericPh: "Введи число…",
    numericUnit: "единицы",
    resumeTitle: "Найден незавершённый вопрос",
    resumeBody: "Продолжить с того места, где остановился?",
    resumeYes: "Продолжить",
    resumeNo: "Начать сначала",
    demoOffline: "Офлайн-демо",
    demoOfflineBody:
      "Это повтор записанной сессии: неверный ответ → карточка ловушки → подсказка → доказательство → штамп. Не зависит от сети.",
    ttsPlay: "Читать вслух",
    ttsStop: "Остановить",
    aiNote:
      "На телефоне нет генерирующего ИИ — это детерминированный IRT-движок. ИИ работает до урока и у учителя.",
    progress: "Прогресс",
    packs: "текстов",
    attemptsRecorded: "ответов записано",
    aiChecked: "ИИ сгенерировал · учитель проверил",
  },
  teacher: {
    title: "Командный центр учителя",
    sources: "Источники данных",
    srcLocal: "Это устройство",
    srcDemo: "Демо-класс",
    srcClass: "По коду класса",
    srcScan: "Отсканировано",
    kpi: "Показатели",
    learners: "Ученики",
    answers: "Ответы",
    avgTheta: "Средняя θ",
    guessedShare: "Угадано без следа",
    heat: "Тепловая карта: ученик × навык",
    heatLegend: "нет / <50 / <75 / ≥75",
    guessedCol: "угадал без следа",
    confidentlyWrong: "Уверенные заблуждения",
    confidentlyWrongHint: "Исправить в первую очередь: ученик был уверен — и ошибся.",
    noConfidentlyWrong: "Таких случаев нет — хорошо!",
    tomorrow: "Группы на завтра",
    tomorrowGroups: "Группы по самому слабому навыку",
    noGroups: "Мало данных",
    recTasks: "Рекомендуемые задания",
    trapRanking: "Рейтинг ловушек",
    trapExposure: "встреча",
    trapFalls: "падений",
    whatTomorrow: "Что делать завтра",
    whatTomorrowPlan: "План урока на 10 минут",
    printMiniSheet: "Печатный мини-лист",
    demoClass: "Включить демо-класс",
    demoFlag: "демо",
    csv: "Скачать CSV",
    print: "Печать",
    invite: "Приглашение",
    classCode: "Код класса",
    createClass: "Создать класс",
    className: "Название класса",
    teacherKey: "Ключ учителя",
    teacherKeyOnce: "Ключ показывается один раз — хранится только в твоём браузере, никогда в URL.",
    teacherKeySaved: "Ключ сохранён в этом браузере",
    restoreBy: "Восстановление по ключу",
    joinLink: "Ссылка для входа",
    joinFullLink: "Полная ссылка",
    inviteQr: "QR-приглашение",
    publishPacks: "Публикация текстов",
    published: "Опубликовано",
    scan: "Сканер",
    scanCamera: "Камера (QR)",
    scanPhoto: "Фото (QR)",
    scanPaste: "Ручной ввод кода",
    scanPastePh: "например: БҮРКІТ-7K2Q…",
    addLearner: "Добавить ученика",
    roster: "Список",
    insights: "Недельные выводы",
    insightsRule: "Вывод по правилам",
    insightsAi: "Вывод ИИ",
    littleData: "Мало данных: нужно ≥3 ответа на навык",
    prePost: "Диагностика: было → стало",
    delta: "изменение",
    studio: "AI Studio",
    studioTitle: "Создание заданий",
    blindSolve: "Ворота слепого решения",
    blindSolveOk: "Решено без ключа",
    blindSolveFail: "Найдены несоответствия",
    balance: "Позиции ответов сбалансированы",
    lengthCue: "Аудит длины-ответа",
    qa: "Ворота качества",
  },
  clubs: {
    title: "Клубы чтения",
    myClubs: "Мои клубы",
    createClub: "Создать клуб",
    clubName: "Название клуба",
    clubBook: "Книга",
    join: "Вступить",
    diary: "Дневник чтения",
    diaryAdd: "Добавить запись",
    diaryTitle: "Что прочитал?",
    minutes: "минут",
    streak: "Дней подряд",
    days: "дн.",
    messages: "Обсуждение",
    send: "Отправить",
    write: "Написать…",
    savedLocal: "Хранится на этом устройстве",
  },
  quizzes: {
    title: "Квизы",
    generate: "Создать квиз (ИИ)",
    topic: "Тема",
    topicPh: "например: стихи Абая, мир животных",
    count: "Число вопросов",
    start: "Начать",
    myQuizzes: "Мои квизы",
    question: "Вопрос",
    of: "/",
    finish: "Завершить",
    yourScore: "Твой результат",
    retry: "Играть снова",
    aiBadge: "сделано ИИ",
    bankBadge: "из банка",
  },
  tutor: {
    title: "ИИ-репетитор (Сократ)",
    intro:
      "Задавай вопрос — но помни: репетитор не называет ответ, он помогает искать. После 6 обменов вернись к тексту.",
    placeholder: "Напиши свой вопрос…",
    send: "Отправить",
    chip1: "Я не понял вопрос",
    chip2: "Где в тексте искать?",
    chip3: "Почему мой ответ неверный?",
    bankReply: "из банка",
    offlineMsg:
      "Сети нет — работает офлайн-банк подсказок. Смотри и кнопку «Подсказка» в тексте.",
    capMsg: "Достигнут лимит обменов: перечитай текст и продолжай.",
    phase: "Режим",
    phaseRetry: "Перечитать — не называть ответ",
    phaseProve: "Доказательство — где искать",
    phaseDone: "Полное объяснение — после ответа",
  },
  agent: {
    modeCoach: "Тренажёр",
    modeAgent: "Агент",
    agentIntro:
      "Я — агент-репетитор: у меня есть веб-поиск, калькулятор, MCP-серверы, коннекторы и управление сайтом OqyLab. Напиши вопрос или выбери навык.",
    placeholder: "Написать агенту…",
    send: "Отправить",
    skills: "Навыки",
    role: "Роль",
    roleStudent: "Ученик",
    roleTeacher: "Учитель",
    roleJudge: "Жюри",
    toolBadge: "инструмент",
    toolFail: "ошибка",
    actionsBadge: "действие выполнено",
    providerBadge: "провайдер",
    offlineMsg: "Нет сети — работают только локальные инструменты (калькулятор, тексты).",
    capMsg: "Достигнут лимит — обнови диалог.",
    connections: "Подключения",
    providersTab: "ИИ-провайдеры",
    mcpTab: "MCP-серверы",
    connectorsTab: "Коннекторы",
    skillsTab: "Навыки",
    usageTab: "Использование",
    discover: "Найти локальные серверы",
    discovering: "Ищем…",
    discoveredNone: "Локальные ИИ-серверы не найдены. Запусти Ollama / LM Studio.",
    addProvider: "Добавить провайдера",
    kindLabel: "Тип",
    baseUrlLabel: "Базовый URL",
    modelLabel: "Модель",
    apiKeyLabel: "API-ключ",
    priorityLabel: "Приоритет",
    testBtn: "Проверить",
    testing: "Проверяем…",
    reachable: "Доступен",
    unreachable: "Недоступен",
    modelsLabel: "моделей",
    removeBtn: "Удалить",
    usageCalls: "вызовов",
    usageTokens: "токенов",
    usageAvg: "средний ответ",
    usageNone: "Сегодня вызовов пока нет.",
    addMcp: "Добавить MCP-сервер",
    mcpUrlPh: "https://… (URL MCP-сервера)",
    mcpToken: "Bearer-токен (необязательно)",
    toolsCount: "инструментов",
    refresh: "Обновить",
    addConnector: "Добавить коннектор",
    connectorUrlPh: "https://… базовый URL API",
    connectorKey: "API-ключ (если нужен)",
    authorize: "Авторизовать",
    connected: "Подключено",
    createSkill: "Создать навык",
    skillTitlePh: "Название навыка",
    skillPromptPh: "Системная инструкция (роль репетитора)",
    starterPh: "Стартовый вопрос (по одному в строке)",
    empty: "Пусто",
  },
  namelab: {
    title: "NameLab — лаборатория имён",
    intro:
      "Исследуй своё имя: значение, известные носители, варианты и статистика. Найти своё имя в текстах культуры — дополнительный стимул читать.",
    input: "Имя",
    inputPh: "например: Абай, Айгерим, Темирлан",
    research: "Исследовать",
    meaning: "Значение",
    famous: "Известные носители",
    variants: "Варианты",
    stats: "Статистика",
    popularity: "Популярность",
    day: "День имени",
    aiBadge: "ИИ дополняет",
    fallbackNote: "Офлайн: работает на данных банка",
  },
  install: {
    title: "Установка и офлайн",
    android: "Android (Chrome)",
    androidSteps:
      "1. Меню (⋮) → «Установить приложение» → «Установить». 2. Иконка появится на главном экране. 3. Открывается без сети.",
    ios: "iPhone / iPad (Safari)",
    iosSteps:
      "1. «Поделиться» → «На экран “Домой”». 2. Иконка появится в Safari. 3. Работает в авиарежиме.",
    desktop: "Компьютер",
    desktopSteps: "Иконка установки в адресной строке → «Установить».",
    offlineCheck: "Готовность к офлайну",
    airplane: "Проверка авиарежимом",
    airplaneSteps:
      "1. Открой эту страницу один раз. 2. Включи авиарежим. 3. Обнови страницу — тренажёр должен работать полностью.",
    swState: "Состояние Service Worker",
    sizeBudget: "Измеренный вес",
    sizeNote: "(gzip, измерено при сборке)",
  },
  pitch: {
    title: "Питч — 10 слайдов",
    slide: "Слайд",
    of: "/",
    fullscreen: "Полный экран",
    allSlides: "Все слайды (печать)",
    live: "ЖИВАЯ ДЕМО: путь ученика",
    liveTeacher: "ЖИВАЯ ДЕМО: центр учителя",
    startTour: "Начать демо-тур",
    stopTour: "Остановить демо-тур",
    staticFallback: "Версия со скриншотами",
    navHint: "← → колесо/свайп — навигация",
    script: "Сценарий (3 мин)",
    scriptTitle: "Питч-сценарий — 3:00 (видеозапись)",
  },
  footer: {
    honesty: "Честность: публикуем только измеренные числа",
    measured: "измерено",
    version: "версия",
    case: "Órleu Hack 2026 · Кейс 3: Образование: читать и понимать",
    waicy: "WAICY 2026 · AI Showcase Track",
  },
  qr: {
    share: "Поделиться по QR",
    showQr: "Показать QR",
    closeQr: "Закрыть",
    parts: "частей",
    partOf: "Часть",
    autoCycle: "Экран меняется каждые 1,5 с",
    wakeLock: "Экран не гаснет",
    progressQr: "QR прогресса",
    sendQr: "Отправить QR",
    received: "Принято",
    badPart: "Часть распознана неверно",
    crcFail: "Контрольная сумма не совпала — отсканируй заново",
    ok: "Верно",
    shortcode: "Короткий код (вручную)",
    shortcodePh: "16 символов",
    shortcodeBad: "Код неверен: контрольный символ не совпал",
    shortcodeOk: "Код принят",
    initials: "Инициалы",
    shortcodeTab: "Короткий код",
    shortcodeCopy: "Скопировать код",
    shortcodeCopied: "Скопировано",
    shortcodeNote:
      "Если QR-сканера нет — запиши этот 16-символьный код и передай учителю вручную. Одна опечатка — код не примется, это защита.",
    iniLabel: "инициалы",
  },
  common: {
    cancel: "Отмена",
    close: "Закрыть",
    save: "Сохранить",
    delete: "Удалить",
    yes: "Да",
    no: "Нет",
    loading: "Загрузка…",
    error: "Ошибка",
    retry: "Повторить",
    copy: "Копировать",
    copied: "Скопировано",
    print: "Печать",
    back: "Назад",
    next: "Далее",
    done: "Готово",
    demo: "демо",
    aiGenerated: "ИИ сгенерировал",
    teacherVerified: "учитель проверил",
    offline: "офлайн",
    never: "никогда",
    syncNow: "Отправить сейчас",
    syncedAt: "отправлено",
    notSynced: "не отправлено",
    joinClass: "Войти в класс",
    classJoined: "Ты в классе",
    classPh: "ABC-123",
    name: "Название",
  },
};


// ============================================================
// English chrome strings (WAICY 2026). Product tone: clear,
// honest, student- and teacher-friendly. Added additively —
// kk remains the primary language of the product.
// ============================================================

const EN: Strings = {
  appName: "OqyLab",
  tagline: "Prove it first — then answer",
  langToggle: "Kazakh / Russian / English",
  themeAuto: "Auto",
  themeLight: "Light",
  themeDark: "Dark",
  offlineReady: "Offline-ready",
  offlineNotReady: "Not ready",
  online: "Online",
  offline: "Offline",
  tabs: {
    reading: "Reading",
    clubs: "Clubs",
    quizzes: "Quizzes",
    tutor: "AI Tutor",
    teacher: "For Teachers",
    namelab: "NameLab",
    install: "Install",
    pitch: "Pitch",
    hall: "Hall",
    family: "Family",
    games: "Skills",
    district: "District",
    jury: "Jury",
  },
  manifesto: {
    kk: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    ru: "Мы не читаем за тебя. Мы учим тебя понимать.",
    en: "We do not read for you. We teach you to understand.",
  },
  more: "More",
  profile: {
    student: "Student",
    changeStudent: "Change student",
    changeTitle: "Change student?",
    changeBody:
      "If another student is using this phone — switch the profile. All progress is safely erased: the new student inherits and sees nothing.",
    changeYes: "Yes, switch",
    changeNo: "Cancel",
    yourCodeNote: "This is your anonymous code. Your name is never sent anywhere.",
  },
  onboarding: {
    title: "Welcome to OqyLab",
    intro:
      "A functional-reading trainer. The rule is simple: an answer only counts when you can prove it with the text.",
    name: "Name (a nickname is fine)",
    namePh: "for example: Ayazhan",
    grade: "Grade",
    langQ: "Language",
    start: "Start",
    identityNote: "This is your code. You can hide your name: in the system you are known by the code.",
    yourCode: "Your code:",
  },
  reading: {
    libraryTitle: "Text library",
    whyThis: "Why this text?",
    whyThisEmpty: "No data yet — start with any text.",
    diagnostic: "Diagnostics",
    diagnosticBefore: "Entry check (before)",
    diagnosticAfter: "Follow-up check (after)",
    diagnosticDone: "Completed",
    diagnosticCaution:
      "Comparing two forms on one device is not proof of learning — only a measurement.",
    growthTitle: "Was → became",
    before: "Before",
    after: "After",
    startText: "Start text",
    continueText: "Continue",
    questionsLeft: "questions left",
    skills: {
      locate: "Finding information",
      interpret: "Making sense",
      evaluate: "Evaluating",
    },
    phaseTrace: "Trace · Evidence",
    phaseAnswer: "Answer",
    phaseReason: "Reason",
    phaseProve: "Prove it",
    phaseDone: "Done",
    traceHint: "Find the proof: mark sentences, table rows or chart columns.",
    notFound: "Couldn't find it",
    check: "Check",
    confidenceQ: "How sure are you?",
    conf1: "Just guessing",
    conf2: "I think so",
    conf3: "Sure",
    reasonQ: "Why? Pick the correct reason — this completes the proof.",
    deferReason: "Not now",
    antiLazyTitle: "Too much selected",
    antiLazyBody:
      "If you highlight everything, the proof is invisible. Remove the extra parts. This attempt does not count (no penalty, no points).",
    antiLazyOk: "Got it",
    evCorrect: "The fragment is chosen correctly.",
    evMissing: "Not enough evidence: one more sentence is needed.",
    evExtra: "Too much: remove some highlights.",
    evWrong: "These fragments are not the proof. Re-read the text and look elsewhere.",
    understood: "Understood! The answer is right, the proof is right.",
    guessed: "The option is right. Now find the exact fragment.",
    guessedProve: "Find the proof — mark the places in the text that answer the question.",
    proved: "Now it is proved!",
    foundWrong: "Look closer: the chosen option contradicts the text.",
    notFoundDiag: "Compare with the text: both the proof and the answer are wrong. See the hint below.",
    wrongDisabled: "This option is locked.",
    trapWhy: "Why this trap worked:",
    hint: "Hint",
    hintStep: "Hint",
    revealEvidence: "Show the evidence",
    withHelp: "with help",
    nextQuestion: "Next question",
    finishText: "Finish text",
    skipQ: "Skip",
    skipNote: "A skipped question does not count",
    diagMode: "Diagnostics mode: no hints, no answer reveal",
    resultTitle: "Result",
    outcomeFull: "Full proof",
    outcomeAlmost: "Almost full",
    outcomePartialGuess: "Right answer, no proof",
    outcomeEvidenceOnly: "Proof right, answer wrong",
    outcomeWrong: "Wrong",
    tracePoints: "trace points",
    stampProved: "PROVED",
    perSkill: "By skill",
    yourTraps: "Your traps",
    shareProgress: "Share via QR",
    diagnoseProfile: "Outcome profile",
    aiClaimLabel: "The AI claims:",
    supported: "The text confirms it",
    contradicted: "Contradicts the text",
    openAnswerPh: "Write the answer in your own words…",
    openAiCoaching: "The AI coach is checking…",
    openRubric: "Scoring rubric (offline)",
    numericPh: "Enter a number…",
    numericUnit: "units",
    resumeTitle: "Unfinished question found",
    resumeBody: "Continue from where you stopped?",
    resumeYes: "Continue",
    resumeNo: "Start over",
    demoOffline: "Offline demo",
    demoOfflineBody:
      "This is a replay of a recorded session: wrong answer → trap card → hint → proof → stamp. It does not depend on the network.",
    ttsPlay: "Read aloud",
    ttsStop: "Stop",
    aiNote:
      "There is no generative AI on the phone — this is a deterministic IRT engine. AI works before the lesson and for the teacher.",
    progress: "Progress",
    packs: "texts",
    attemptsRecorded: "answers recorded",
    aiChecked: "AI-generated · teacher-checked",
  },
  teacher: {
    title: "Teacher command center",
    sources: "Data sources",
    srcLocal: "This device",
    srcDemo: "Demo class",
    srcClass: "By class code",
    srcScan: "Scanned",
    kpi: "Indicators",
    learners: "Learners",
    answers: "Answers",
    avgTheta: "Average θ",
    guessedShare: "Guessed without a trace",
    heat: "Heatmap: student × skill",
    heatLegend: "none / <50 / <75 / ≥75",
    guessedCol: "guessed, no trace",
    confidentlyWrong: "Confident misconceptions",
    confidentlyWrongHint: "Fix these first: the student was sure — and wrong.",
    noConfidentlyWrong: "No such cases — good!",
    tomorrow: "Groups for tomorrow",
    tomorrowGroups: "Groups by weakest skill",
    noGroups: "Not enough data",
    recTasks: "Recommended tasks",
    trapRanking: "Trap ranking",
    trapExposure: "exposures",
    trapFalls: "falls",
    whatTomorrow: "What to do tomorrow",
    whatTomorrowPlan: "10-minute lesson plan",
    printMiniSheet: "Printable mini-sheet",
    demoClass: "Enable demo class",
    demoFlag: "demo",
    csv: "Download CSV",
    print: "Print",
    invite: "Invite",
    classCode: "Class code",
    createClass: "Create class",
    className: "Class name",
    teacherKey: "Teacher key",
    teacherKeyOnce: "The key is shown once — it is stored only in your browser, never in the URL.",
    teacherKeySaved: "Key saved in this browser",
    restoreBy: "Restore by key",
    joinLink: "Join link",
    joinFullLink: "Full link",
    inviteQr: "QR invitation",
    publishPacks: "Publish texts",
    published: "Published",
    scan: "Scanner",
    scanCamera: "Camera (QR)",
    scanPhoto: "Photo (QR)",
    scanPaste: "Enter code manually",
    scanPastePh: "for example: BÜRKİT-7K2Q…",
    addLearner: "Add learner",
    roster: "Roster",
    insights: "Weekly insights",
    insightsRule: "Rule-based insight",
    insightsAi: "AI insight",
    littleData: "Little data: ≥3 answers per skill needed",
    prePost: "Diagnostics: before → after",
    delta: "change",
    studio: "AI Studio",
    studioTitle: "Task creation",
    blindSolve: "Blind-solve gate",
    blindSolveOk: "Solved without the key",
    blindSolveFail: "Mismatches found",
    balance: "Answer positions are balanced",
    lengthCue: "Length-cue audit",
    qa: "Quality gate",
  },
  clubs: {
    title: "Reading clubs",
    myClubs: "My clubs",
    createClub: "Create a club",
    clubName: "Club name",
    clubBook: "Book",
    join: "Join",
    diary: "Reading diary",
    diaryAdd: "Add an entry",
    diaryTitle: "What did you read?",
    minutes: "minutes",
    streak: "Days in a row",
    days: "d",
    messages: "Discussion",
    send: "Send",
    write: "Write…",
    savedLocal: "Stored on this device",
  },
  quizzes: {
    title: "Quizzes",
    generate: "Create a quiz (AI)",
    topic: "Topic",
    topicPh: "for example: Abay's poems, the animal world",
    count: "Number of questions",
    start: "Start",
    myQuizzes: "My quizzes",
    question: "Question",
    of: "/",
    finish: "Finish",
    yourScore: "Your score",
    retry: "Play again",
    aiBadge: "AI-made",
    bankBadge: "from the bank",
  },
  tutor: {
    title: "AI Tutor (Socratic)",
    intro:
      "Ask a question — but remember: the tutor never names the answer, it helps you search. After 6 exchanges, go back to the text.",
    placeholder: "Write your question…",
    send: "Send",
    chip1: "I didn't understand the question",
    chip2: "Where in the text should I look?",
    chip3: "Why is my answer wrong?",
    bankReply: "from the bank",
    offlineMsg:
      "No network — the offline hint bank is working. See also the “Hint” button in the text.",
    capMsg: "Exchange limit reached: re-read the text and continue.",
    phase: "Mode",
    phaseRetry: "Re-read — never the answer",
    phaseProve: "Proof — where to look",
    phaseDone: "Full explanation — after the answer",
  },
  agent: {
    modeCoach: "Coach",
    modeAgent: "Agent",
    agentIntro:
      "I am your agentic tutor: web search, a calculator, MCP servers, connectors and full control of the OqyLab website. Ask anything or pick a skill.",
    placeholder: "Ask the agent…",
    send: "Send",
    skills: "Skills",
    role: "Role",
    roleStudent: "Student",
    roleTeacher: "Teacher",
    roleJudge: "Judge",
    toolBadge: "tool",
    toolFail: "error",
    actionsBadge: "action done",
    providerBadge: "provider",
    offlineMsg: "No network — only local tools work (calculator, texts).",
    capMsg: "Turn limit reached — refresh the chat.",
    connections: "Connections",
    providersTab: "AI providers",
    mcpTab: "MCP servers",
    connectorsTab: "Connectors",
    skillsTab: "Skills",
    usageTab: "Usage",
    discover: "Find local servers",
    discovering: "Scanning…",
    discoveredNone: "No local AI servers found. Start Ollama / LM Studio first.",
    addProvider: "Add provider",
    kindLabel: "Type",
    baseUrlLabel: "Base URL",
    modelLabel: "Model",
    apiKeyLabel: "API key",
    priorityLabel: "Priority",
    testBtn: "Test",
    testing: "Testing…",
    reachable: "Reachable",
    unreachable: "Unreachable",
    modelsLabel: "models",
    removeBtn: "Remove",
    usageCalls: "calls",
    usageTokens: "tokens",
    usageAvg: "avg reply",
    usageNone: "No calls today yet.",
    addMcp: "Add MCP server",
    mcpUrlPh: "https://… (MCP server URL)",
    mcpToken: "Bearer token (optional)",
    toolsCount: "tools",
    refresh: "Refresh",
    addConnector: "Add connector",
    connectorUrlPh: "https://… API base URL",
    connectorKey: "API key (if required)",
    authorize: "Authorize",
    connected: "Connected",
    createSkill: "Create skill",
    skillTitlePh: "Skill name",
    skillPromptPh: "System instruction (the tutor's role)",
    starterPh: "Starter question (one per line)",
    empty: "Empty",
  },
  namelab: {
    title: "NameLab — the name laboratory",
    intro:
      "Research your name: meaning, famous namesakes, variants and statistics. Finding your own name in cultural texts is one more reason to read.",
    input: "Name",
    inputPh: "for example: Abay, Aigerim, Temirlan",
    research: "Research",
    meaning: "Meaning",
    famous: "Famous namesakes",
    variants: "Variants",
    stats: "Statistics",
    popularity: "Popularity",
    day: "Name day",
    aiBadge: "AI adds more",
    fallbackNote: "Offline: runs on bank data",
  },
  install: {
    title: "Install and offline",
    android: "Android (Chrome)",
    androidSteps:
      "1. Menu (⋮) → “Install app” → “Install”. 2. The icon appears on the home screen. 3. Opens without network.",
    ios: "iPhone / iPad (Safari)",
    iosSteps:
      "1. “Share” → “Add to Home Screen”. 2. The icon appears. 3. Works in airplane mode.",
    desktop: "Computer",
    desktopSteps: "Install icon in the address bar → “Install”.",
    offlineCheck: "Offline readiness",
    airplane: "Test with airplane mode",
    airplaneSteps:
      "1. Open this page once. 2. Turn on airplane mode. 3. Reload the page — the trainer must keep working fully.",
    swState: "Service Worker state",
    sizeBudget: "Measured weight",
    sizeNote: "(gzip, measured at build)",
  },
  pitch: {
    title: "Pitch — 10 slides",
    slide: "Slide",
    of: "/",
    fullscreen: "Fullscreen",
    allSlides: "All slides (print)",
    live: "LIVE DEMO: the student path",
    liveTeacher: "LIVE DEMO: teacher center",
    startTour: "Start the demo tour",
    stopTour: "Stop the demo tour",
    staticFallback: "Screenshots version",
    navHint: "← → wheel/swipe to navigate",
    script: "Script (3 min)",
    scriptTitle: "Pitch script — 3:00 (video recording)",
  },
  footer: {
    honesty: "Honesty: we publish only measured numbers",
    measured: "measured",
    version: "version",
    case: "Órleu Hack 2026 · Case 3: Education: reading and understanding",
    waicy: "WAICY 2026 · AI Showcase Track",
  },
  qr: {
    share: "Share via QR",
    showQr: "Show QR",
    closeQr: "Close",
    parts: "parts",
    partOf: "Part",
    autoCycle: "The screen changes every 1.5 s",
    wakeLock: "Screen stays on",
    progressQr: "Progress QR",
    sendQr: "Send QR",
    received: "Received",
    badPart: "Part recognized incorrectly",
    crcFail: "Checksum mismatch — scan again",
    ok: "Correct",
    shortcode: "Short code (manual)",
    shortcodePh: "16 characters",
    shortcodeBad: "Wrong code: the check character doesn't match",
    shortcodeOk: "Code accepted",
    initials: "Initials",
    shortcodeTab: "Short code",
    shortcodeCopy: "Copy code",
    shortcodeCopied: "Copied",
    shortcodeNote:
      "No QR scanner? Write down this 16-character code and pass it to the teacher by hand. One typo and the code is rejected — that is the protection.",
    iniLabel: "initials",
  },
  common: {
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    delete: "Delete",
    yes: "Yes",
    no: "No",
    loading: "Loading…",
    error: "Error",
    retry: "Retry",
    copy: "Copy",
    copied: "Copied",
    print: "Print",
    back: "Back",
    next: "Next",
    done: "Done",
    demo: "demo",
    aiGenerated: "AI-generated",
    teacherVerified: "teacher-checked",
    offline: "offline",
    never: "never",
    syncNow: "Send now",
    syncedAt: "sent",
    notSynced: "not sent",
    joinClass: "Join a class",
    classJoined: "You are in the class",
    classPh: "ABC-123",
    name: "Name",
  },
};

export const STRINGS: Record<Lang, Strings> = { kk: KK, ru: RU, en: EN };

export function t(lang: Lang): Strings {
  return STRINGS[lang] ?? KK;
}

// Trap display names (bilingual).
export const TRAP_NAMES: Record<
  string,
  { kk: string; ru: string; en: string }
> = {
  word_match: { kk: "Сөз сәйкестігі", ru: "Совпадение слов", en: "Word match" },
  near_detail: { kk: "Жақын деталь", ru: "Близкая деталь", en: "Near detail" },
  outside_knowledge: { kk: "Мәтіннен тыс білім", ru: "Знание вне текста", en: "Outside knowledge" },
  overgeneralize: { kk: "Асыра сілтеу", ru: "Слишком общий вывод", en: "Overgeneralizing" },
  opposite: { kk: "Кері мағына", ru: "Противоположное", en: "Opposite meaning" },
  misread_table: { kk: "Кесте қатесі", ru: "Ошибка чтения таблицы", en: "Table misread" },
};
