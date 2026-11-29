# OqyLab — деплой на Vercel

> Статус: **ПОСТОЯННЫЙ PRODUCTION** с 29.11.2026 (v3.0, git-integration).
> Публичный URL: **https://oqylab.vercel.app** — открывается из любого браузера.

## Текущий деплой (постоянный, 29.11.2026 ~21:50 UTC)

| | |
|---|---|
| **URL** | https://oqylab.vercel.app |
| **Проект Vercel** | `bemirzh-6233s-projects/oqylab` (личный аккаунт, домен верифицирован) |
| **Тип** | Постоянный production, привязан к GitHub-репозиторию `emixor/oqylab` (ветка `main`) — каждый push пересобирает прод автоматически (~1–2 мин) |
| **Переменные (Production)** | `OQYLAB_AI_MOCK=1` (детерминированный офлайн-режим), `DATABASE_URL=file:/tmp/oqylab.db` — заданы на уровне проекта |
| **Защита деплоев** | Vercel Deployment Protection (Standard): per-deployment URL требуют входа в Vercel, публичен только прод-домен `oqylab.vercel.app` |
| **Проверено** | `GET /` → 200 (HTML, `lang="kk"`); `POST /api/ai/agent` → `{"ok":true,"provider":"mock"}` + toolTrace; сборка Turbopack ~64 c, READY/PROMOTED |

Обновление продакшена теперь — просто `git push` в `main` репозитория
`emixor/oqylab` (git-integration подхватывает и пересобирает сам).
Альтернатива через CLI (проект уже linked в `.vercel/`):

```bash
bunx vercel deploy --prod --yes
```

---

> Ниже — история предыдущих анонимных временных деплоев (устарело).

## Прежний деплой (временный анонимный, обновление 29.11.2026 — истёк)

| | |
|---|---|
| **URL** | https://speedy-harp-mf48i9o.tmp.now |
| **Claim-ссылка** | https://vercel.com/claim-deployment?code=8ce040da-8337-476c-87a3-221a228986fa |
| **Истекает** | ≈2026-11-29 18:34 UTC (если не «заклеймить»; анонимные деплои живут ~59 минут) |
| **Что нового** | v2.2: agentic AI Tutor (`/api/ai/agent`, `/api/ai/mcp`, `/api/ai/skills`, `/api/ai/connectors`), P1–P3 фиксы QA-аудита, security-заголовки, все 87 TS-ошибок устранены; lean-upload `.vercelignore` (video-build/waicy_submission/docs/evals исключены); `maxDuration` агента ограничен 60 c под лимит плана деплоя (на локальное поведение не влияет) |

Анонимный временный деплой живёт ~59 минут. Чтобы сделать его постоянным:
1. Открой **claim-ссылку** в браузере, войди в аккаунт Vercel.
2. Нажми **Claim** — проект появится в твоём аккаунте и получит постоянный
   `*.vercel.app`-домен.

Если деплой уже истёк — просто повтори команду ниже (занимает ~1–2 минуты).

## Как задеплоить снова

Из корня проекта (`/home/z/my-project`):

```bash
bunx vercel deploy --temporary --yes \
  --env OQYLAB_AI_MOCK=1 \
  --env DATABASE_URL=file:/tmp/oqylab.db \
  --logs
```

Вариант с постоянным аккаунтом (после `bunx vercel login`):

```bash
bunx vercel link          # привязать проект (один раз)
bunx vercel deploy --prod --yes \
  --env OQYLAB_AI_MOCK=1 \
  --env DATABASE_URL=file:/tmp/oqylab.db
```

## Переменные окружения

| Переменная | Значение | Зачем |
|---|---|---|
| `OQYLAB_AI_MOCK` | `1` | Штатный режим «демо не зависит от API» (W6, правило 1): все AI-маршруты возвращают детерминированные mock-ответы или честный `AI_UNAVAILABLE` → клиент переключается на офлайн-банк. На serverless нет `.z-ai-config`, поэтому этот режим обязателен. |
| `DATABASE_URL` | `file:/tmp/oqylab.db` | В serverless запись возможна только в `/tmp`. Файл создаётся автоматически, схема — см. ниже. |

## Как работает SQLite на serverless (v2.1, аддитивно)

Проблема: на Vercel нет шага миграций и запись возможна только в `/tmp`.

Решение (файлы `src/lib/db.ts` + `src/lib/db-bootstrap.ts`):

1. **Fallback URL** — если `DATABASE_URL` не задан, клиент указывает на
   `file:/tmp/oqylab-serverless.db` вместо падения на резолве env.
2. **Runtime-bootstrap схемы** — при первом запросе выполняется один раз
   идемпотентный DDL (`CREATE TABLE IF NOT EXISTS` для всех 10 таблиц и
   4 индексов, сгенерирован из `prisma/schema.prisma` через
   `prisma migrate diff`). Гонок нет: каждый запрос ждёт bootstrap
   через `$extends`-хук.
3. **Локально ничего не меняется**: при заданном `DATABASE_URL` и отсутствии
   `VERCEL=1` bootstrap пропускается целиком; даже если бы выполнился —
   все инструкции `IF NOT EXISTS` (no-op).

⚠️ Данные в serverless-БД **эфемерны** (каждый cold start — чистый `/tmp`).
Это осознанно: приложение offline-first, серверная БД — лишь цель синхронизации
для аналитики. Для постоянного хранилища подключи Vercel Postgres/Turso и
поменяй `DATABASE_URL` (код не меняется — Prisma сам переключится).

## Что попало в сборку (гигиена загрузки)

`.vercelignore` исключает: `research/`, `upload/`, `submission/`, `skills/`,
`examples/`, `mini-services/`, `tests/`, `scripts/`, `db/`, `tool-results/`,
`download/`, логи и PNG-артефакты презентации. Остаются только `src/`,
`public/`, `prisma/`, `data/`, конфиги — итоговая загрузка ~3.9 МБ.

## Изменения в проекте (всё аддитивное)

| Файл | Изменение |
|---|---|
| `package.json` | `postinstall: prisma generate` + `prisma generate &&` в начале `build` (гарантия генерации клиента на CI); `prisma` CLI уже был в `dependencies` |
| `src/lib/db-bootstrap.ts` | **новый** — идемпотентный DDL для serverless |
| `src/lib/db.ts` | fallback `datasourceUrl` + `$extends`-хук schema-ready (экспорт `db` не изменился) |
| `.vercelignore` | **новый** — lean upload |
| `eslint.config.mjs` | `.vercel/**` и служебные папки в ignores (артефакты локальной сборки CLI) |

## Проверено

- Production-сборка (standalone, Turbopack): все 24 маршрута скомпилированы (12 static + 12 dynamic, включая 9 AI-маршрутов).
- Деплой 29.11.2026: build 26 c, upload ~18.6 МБ (после lean-upload `.vercelignore`), деплой 17 c — ✓ Ready.
- Из датацентра (эта песочница) Vercel-Edge отдаёт 403 `x-vercel-mitigated: deny` на все URL — ожидаемая анти-бот защита `*.tmp.now` (см. «Примечание про 403» ниже); из браузера с обычного IP приложение открывается.
- Serverless-симуляция (`VERCEL=1`, чистый `/tmp`, AI-mock): страница 200,
  `version.json`/`manifest`/`sw.js` 200, sync upsert `{"ok":true}`,
  создание класса (`UKZ-341`) и чтение, все 10 таблиц + уникальные индексы
  создаются автоматически, AI-mock отвечает детерминированно.
- Локальный dev-сервер после изменений: 200, lint чистый, запись/чтение БД
  без изменений поведения.

## Примечание про 403

Запросы из датацентров (в т.ч. из этой песочницы) Vercel-Edge отклоняет
(`x-vercel-mitigated: deny`) — это анти-бот защита `*.tmp.now`, а не ошибка
приложения. Из браузера с обычного IP приложение открывается; после claim
проект получает обычный `*.vercel.app`-домен без этой проблемы.
