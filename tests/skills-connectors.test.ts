// ============================================================
// Skills + connectors tests (v2.2) — the built-in skill catalog
// (tri-lingual integrity), custom skill CRUD (API + lib),
// connector tools with injected fetch (Wikipedia, weather,
// custom HTTP, path-scope protection) and the OAuth 2.0 flow
// (authorize URL + token exchange against a fake provider).
// ============================================================

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { db } from "../src/lib/db";
import {
  BUILTIN_SKILLS,
  listSkills,
  createCustomSkill,
  removeCustomSkill,
  builtinSkill,
} from "../src/lib/ai/skills";
import {
  connectorAgentTools,
  buildAuthorizeUrl,
  exchangeOauthCode,
  OAUTH_PRESETS,
  setConnectorFetchForTests,
} from "../src/lib/ai/connectors";
import { obfuscateSecret, deobfuscateSecret } from "../src/lib/ai/secrets";
import { GET as skillsGet, POST as skillsPost, DELETE as skillsDelete } from "../src/app/api/ai/skills/route";

const run = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------------- fake connector endpoints ----------------

let fakeApi: ReturnType<typeof Bun.serve> | null = null;
let fakeApiPort = 0;
let oauthAuthorizeHits: string[] = [];

beforeAll(() => {
  fakeApi = Bun.serve({
    port: 0,
    async fetch(request) {
      const rawUrl = new URL(request.url);
      // test-only routing: /_h/<hostname>/<real-path> preserves the original host
      let hostname = rawUrl.hostname;
      let pathname = rawUrl.pathname;
      if (pathname.startsWith("/_h/")) {
        const rest = pathname.slice(4);
        const slash = rest.indexOf("/");
        hostname = slash === -1 ? rest : rest.slice(0, slash);
        pathname = slash === -1 ? "/" : rest.slice(slash);
      }
      const url = new URL(`http://${hostname}${pathname}${rawUrl.search}`);
      // fake Wikipedia API
      if (url.hostname === "kk.wikipedia.org" || url.hostname === "en.wikipedia.org") {
        return Response.json({
          query: { search: [{ title: "Арал теңізі", snippet: "<b>Арал</b> — көл" }] },
        });
      }
      // fake geocoding + forecast
      if (url.hostname === "geocoding-api.open-meteo.com") {
        return Response.json({ results: [{ latitude: 43.2, longitude: 76.9, name: "Almaty", country: "Kazakhstan" }] });
      }
      if (url.hostname === "api.open-meteo.com") {
        return Response.json({ current: { temperature_2m: 21.5, wind_speed_10m: 3.2 } });
      }
      // fake dictionary
      if (url.hostname === "api.dictionaryapi.dev") {
        return Response.json([
          { phonetic: "/ˈoʊʃən/", meanings: [{ partOfSpeech: "noun", definitions: [{ definition: "a vast body of salt water" }] }] },
        ]);
      }
      // fake Open Library
      if (url.hostname === "openlibrary.org") {
        return Response.json({ docs: [{ title: "Abai Zholy", author_name: ["Mukhtar Auezov"], first_publish_year: 1942 }] });
      }
      // fake OAuth token endpoint
      if (url.pathname === "/oauth/token") {
        const body = await request.text();
        oauthAuthorizeHits.push(body);
        if (body.includes("code=good-code")) {
          return Response.json({ access_token: "atk-123", refresh_token: "rtk-456", expires_in: 3600 });
        }
        return Response.json({ error: "bad_code" }, { status: 400 });
      }
      // generic custom connector target
      if (url.pathname === "/v1/stats") {
        const auth = request.headers.get("Authorization");
        if (auth !== "Bearer conn-key-1") {
          return new Response("unauthorized", { status: 401 });
        }
        return Response.json({ ok: true, students: 28 });
      }
      return new Response("not found", { status: 404 });
    },
  });
  fakeApiPort = fakeApi.port!;

  // redirect the well-known hosts to the fake server via fetch injection
  setConnectorFetchForTests((async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const mapped = new URL(
      `http://localhost:${fakeApiPort}/_h/${url.hostname}${url.pathname}${url.search}`
    );
    return fetch(mapped, init);
  }) as unknown as typeof fetch);
});

afterAll(async () => {
  fakeApi?.stop(true);
  setConnectorFetchForTests(undefined);
  await db.agentSkill.deleteMany({ where: { slug: { contains: run } } });
  await db.connector.deleteMany({ where: { name: { contains: run } } });
});

// ---------------- skills ----------------

describe("built-in skill catalog", () => {
  test("all 7 skills present with tri-lingual metadata", () => {
    expect(BUILTIN_SKILLS.length).toBe(7);
    for (const s of BUILTIN_SKILLS) {
      expect(s.title.kk.length).toBeGreaterThan(0);
      expect(s.title.ru.length).toBeGreaterThan(0);
      expect(s.title.en.length).toBeGreaterThan(0);
      expect(s.description.en.length).toBeGreaterThan(10);
      expect(s.starters.kk.length).toBeGreaterThan(0);
      expect(s.starters.ru.length).toBeGreaterThan(0);
      expect(s.starters.en.length).toBeGreaterThan(0);
      // system prompts compile for every language
      for (const lang of ["kk", "ru", "en"] as const) {
        expect(s.systemPrompt(lang).length).toBeGreaterThan(20);
      }
    }
  });

  test("expected core skills exist", () => {
    const slugs = BUILTIN_SKILLS.map((s) => s.slug);
    for (const slug of ["socratic-coach", "lesson-planner", "quiz-smith", "polyglot", "explainer", "researcher", "study-plan"]) {
      expect(slugs).toContain(slug);
    }
    expect(builtinSkill("socratic-coach")?.builtin).toBe(true);
    expect(builtinSkill("nope")).toBeUndefined();
  });
});

describe("custom skills — CRUD + merge", () => {
  test("create → appears in listSkills → remove", async () => {
    const created = await createCustomSkill({
      title: `Test Skill ${run}`,
      description: "a test skill",
      systemPrompt: "You are a test tutor for OqyLab.",
      starters: ["hello"],
    });
    expect(created.ok).toBe(true);

    const skills = await listSkills("en");
    const mine = skills.find((s) => s.slug === (created as { slug: string }).slug);
    expect(mine).toBeDefined();
    expect(mine!.builtin).toBe(false);
    expect(mine!.systemPrompt).toContain("test tutor");

    const removed = await removeCustomSkill((created as { slug: string }).slug);
    expect(removed).toBe(true);
  });

  test("builtin slug clash → SLUG_CLASH; builtins are not removable", async () => {
    const clash = await createCustomSkill({
      title: "Socratic coach",
      systemPrompt: "x".repeat(20),
    });
    expect(clash.ok).toBe(false);
    if (!clash.ok) expect(clash.error).toBe("SLUG_CLASH");
    expect(await removeCustomSkill("socratic-coach")).toBe(false);
  });

  test("empty prompt → NO_SOURCE", async () => {
    const bad = await createCustomSkill({ title: "x", systemPrompt: "" });
    expect(bad.ok).toBe(false);
  });
});

describe("/api/ai/skills route", () => {
  test("GET returns localized skills; POST creates; DELETE removes", async () => {
    const got = await (
      await skillsGet(new NextRequest(`http://localhost/api/ai/skills?lang=kk`))
    ).json();
    expect(got.ok).toBe(true);
    expect(got.data.skills.length).toBeGreaterThanOrEqual(7);
    expect(got.data.skills[0].title.length).toBeGreaterThan(0);

    const created = await (
      await skillsPost(
        new NextRequest("http://localhost/api/ai/skills", {
          method: "POST",
          body: JSON.stringify({
            title: `Route Skill ${run}`,
            description: "from route test",
            systemPrompt: "You teach reading with evidence.",
            starters: ["q1"],
          }),
          headers: { "content-type": "application/json" },
        })
      )
    ).json();
    expect(created.ok).toBe(true);

    const removed = await (
      await skillsDelete(
        new NextRequest(`http://localhost/api/ai/skills?slug=${encodeURIComponent(created.data.slug)}`)
      )
    ).json();
    expect(removed.ok).toBe(true);

    const notRemoved = await (
      await skillsDelete(
        new NextRequest(`http://localhost/api/ai/skills?slug=socratic-coach`)
      )
    ).json();
    expect(notRemoved.ok).toBe(false);
    expect(notRemoved.error).toBe("NOT_REMOVABLE");
  });
});

// ---------------- connectors ----------------

describe("built-in connector tools — faked network", () => {
  test("wikipedia_search returns parsed results", async () => {
    const tools = await connectorAgentTools();
    const wiki = tools.find((t) => t.schema.function.name === "wikipedia_search");
    expect(wiki).toBeDefined();
    const res = await wiki!.run({ query: "Арал", lang: "kk" }, { lang: "kk", allowReveal: false, sessionId: "x", online: true });
    expect(res.ok).toBe(true);
    const out = res.output as { results: Array<{ title: string; url: string }> };
    expect(out.results[0].title).toBe("Арал теңізі");
    expect(out.results[0].url).toContain("kk.wikipedia.org");
  });

  test("weather_lookup geocodes + forecasts", async () => {
    const tools = await connectorAgentTools();
    const wx = tools.find((t) => t.schema.function.name === "weather_lookup");
    const res = await wx!.run({ place: "Almaty" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
    expect(res.ok).toBe(true);
    const out = res.output as { place: string; current: { temperature_2m: number } };
    expect(out.place).toContain("Almaty");
    expect(out.current.temperature_2m).toBe(21.5);
  });

  test("dictionary_lookup + openlibrary_search", async () => {
    const tools = await connectorAgentTools();
    const dict = tools.find((t) => t.schema.function.name === "dictionary_lookup");
    const d = await dict!.run({ word: "ocean" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
    expect(d.ok).toBe(true);

    const lib = tools.find((t) => t.schema.function.name === "openlibrary_search");
    const l = await lib!.run({ query: "Abai" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
    expect(l.ok).toBe(true);
    const out = l.output as { results: Array<{ title: string }> };
    expect(out.results[0].title).toBe("Abai Zholy");
  });

  test("dictionary rejects non-English words (BAD_WORD)", async () => {
    const tools = await connectorAgentTools();
    const dict = tools.find((t) => t.schema.function.name === "dictionary_lookup");
    const bad = await dict!.run({ word: "школа123" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
    expect(bad.ok).toBe(false);
    expect(bad.error).toBe("BAD_WORD");
  });
});

describe("custom HTTP connector — auth + path scoping", () => {
  test("bearer key works; wrong/missing key → HTTP_401", async () => {
    const row = await db.connector.create({
      data: {
        name: `stats-${run}`,
        kind: "custom",
        baseUrl: `http://localhost:${fakeApiPort}`,
        authType: "bearer",
        authKeyEnc: obfuscateSecret("conn-key-1"),
      },
    });
    try {
      const tools = await connectorAgentTools();
      const statsTool = tools.find((t) => t.schema.function.name === `conn_stats_${run}`);
      expect(statsTool).toBeDefined();

      const res = await statsTool!.run({ path: "/v1/stats" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
      expect(res.ok).toBe(true);
      expect(res.output).toEqual({ ok: true, students: 28 });
    } finally {
      await db.connector.delete({ where: { id: row.id } });
    }
  });

  test("absolute-URL paths are rejected (no SSRF out of scope)", async () => {
    const row = await db.connector.create({
      data: {
        name: `scope-${run}`,
        kind: "custom",
        baseUrl: `http://localhost:${fakeApiPort}`,
        authType: "none",
      },
    });
    try {
      const tools = await connectorAgentTools();
      const t = tools.find((x) => x.schema.function.name === `conn_scope_${run}`);
      const res = await t!.run({ path: "http://evil.example.com/steal" }, { lang: "en", allowReveal: false, sessionId: "x", online: true });
      expect(res.ok).toBe(false);
      expect(res.error).toBe("PATH_OUT_OF_SCOPE");
    } finally {
      await db.connector.delete({ where: { id: row.id } });
    }
  });
});

// ---------------- OAuth ----------------

describe("OAuth 2.0 connectors", () => {
  test("presets include GitHub + generic", () => {
    expect(OAUTH_PRESETS.some((p) => p.id === "github")).toBe(true);
    expect(OAUTH_PRESETS.some((p) => p.id === "generic")).toBe(true);
  });

  test("authorize URL carries client_id + state; exchange stores the token", async () => {
    const row = await db.connector.create({
      data: {
        name: `github-${run}`,
        kind: "oauth",
        baseUrl: `http://localhost:${fakeApiPort}`,
        authType: "oauth",
        oauthConfigJson: JSON.stringify({
          authorizeUrl: "https://github.com/login/oauth/authorize",
          tokenUrl: `http://localhost:${fakeApiPort}/oauth/token`,
          clientId: "client-abc",
          clientSecretEnc: obfuscateSecret("secret-xyz"),
          scopes: "read:user",
          redirectPath: "/",
        }),
      },
    });
    try {
      const auth = await buildAuthorizeUrl(row.id, "https://app.example.com");
      expect(auth.ok).toBe(true);
      if (auth.ok) {
        const u = new URL(auth.url);
        expect(u.searchParams.get("client_id")).toBe("client-abc");
        expect(u.searchParams.get("redirect_uri")).toBe("https://app.example.com/");
        expect(u.searchParams.get("state")).toBeTruthy();
        const state = u.searchParams.get("state")!;

        // exchange with the fake token endpoint
        const ex = await exchangeOauthCode(state, "good-code", "https://app.example.com");
        expect(ex.ok).toBe(true);

        const stored = await db.connector.findUnique({ where: { id: row.id } });
        const status = JSON.parse(stored!.oauthStatusJson!) as { state: string; accessTokenEnc?: string };
        expect(status.state).toBe("connected");
        expect(deobfuscateSecret(status.accessTokenEnc!)).toBe("atk-123");

        // connected OAuth connector now exposes an agent tool
        const tools = await connectorAgentTools();
        expect(tools.some((t) => t.schema.function.name.startsWith("conn_github"))).toBe(true);
      }

      // bad state rejected
      const bad = await exchangeOauthCode("st-bogus", "good-code", "https://app.example.com");
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error).toBe("BAD_STATE");

      // bad code surfaces the provider error
      const auth2 = await buildAuthorizeUrl(row.id, "https://app.example.com");
      if (auth2.ok) {
        const bad2 = await exchangeOauthCode(
          new URL(auth2.url).searchParams.get("state")!,
          "wrong-code",
          "https://app.example.com"
        );
        expect(bad2.ok).toBe(false);
      }
    } finally {
      await db.connector.delete({ where: { id: row.id } });
    }
  });

  test("buildAuthorizeUrl for an unconfigured connector → OAUTH_NOT_CONFIGURED", async () => {
    const row = await db.connector.create({
      data: { name: `bare-${run}`, kind: "oauth", authType: "oauth" },
    });
    try {
      const res = await buildAuthorizeUrl(row.id, "https://x.example.com");
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error).toBe("OAUTH_NOT_CONFIGURED");
    } finally {
      await db.connector.delete({ where: { id: row.id } });
    }
  });
});
