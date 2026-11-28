// ============================================================
// Live demo recording for the WAICY 2026 demo video (v3).
// One continuous Playwright video of the real app (English,
// WAICY mode) with a custom animated cursor; a JSON timeline
// (beat -> [start, end] video-seconds) is logged for slicing.
//
// Run: bun run video-build/record_demo.ts
// Out: video-build/recordings/demo.webm + timeline.json
// ============================================================
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync, existsSync, statSync, renameSync } from "fs";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;
const OUT_DIR = "/home/z/my-project/video-build/recordings";
mkdirSync(OUT_DIR, { recursive: true });

// human-like helpers -------------------------------------------------------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function humanMove(page: import("playwright-core").Page, x: number, y: number) {
  // move in a few steps for natural motion in the recording
  const box = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(
      x * (i / steps) + box.w * 0.42 * (1 - i / steps),
      y * (i / steps) + box.h * 0.38 * (1 - i / steps),
      { steps: 1 }
    );
    await sleep(14);
  }
}

async function hoverClick(
  page: import("playwright-core").Page,
  loc: import("playwright-core").Locator,
  settle = 700,
  pos?: { x: number; y: number }
) {
  await loc.waitFor({ state: "visible", timeout: 10000 });
  await loc.scrollIntoViewIfNeeded();
  await sleep(settle);
  let box = await loc.boundingBox();
  if (!box) throw new Error("no bbox");
  // push targets out from under the sticky header (~y<200)
  let guard = 0;
  while (box.y < 210 && guard++ < 8) {
    await page.mouse.wheel(0, 170);
    await sleep(200);
    const nb = await loc.boundingBox();
    if (!nb) break;
    box = nb;
  }
  const px = pos ? pos.x : box.width / 2;
  const py = pos ? pos.y : box.height / 2;
  await humanMove(page, box.x + px, box.y + py);
  await sleep(150);
  // Playwright's verified click (hit-target checked) at the same point
  try {
    await loc.click({ position: pos ?? { x: box.width / 2, y: box.height / 2 }, timeout: 6000 });
  } catch {
    await loc.click({ timeout: 6000 }); // fallback: let Playwright scroll & retry
  }
  await sleep(250);
}

async function slowType(page: import("playwright-core").Page, loc: import("playwright-core").Locator, text: string) {
  await loc.click();
  await sleep(250);
  for (const ch of text) {
    await page.keyboard.type(ch, { delay: 55 + Math.random() * 45 });
  }
}

async function slowScroll(page: import("playwright-core").Page, from: number, to: number, ms: number) {
  const steps = Math.max(6, Math.round(Math.abs(to - from) / 120));
  for (let i = 1; i <= steps; i++) {
    const y = from + (to - from) * (i / steps);
    await page.mouse.wheel(0, (to - from) / steps);
    await sleep(ms / steps);
  }
}

// timeline ------------------------------------------------------------------
const t0 = Date.now();
const vtime = () => (Date.now() - t0) / 1000;
const timeline: Array<{ id: string; start: number; end: number }> = [];
let beatStart = vtime();
function mark(id: string) {
  const end = vtime();
  timeline.push({ id, start: beatStart, end });
  beatStart = end;
  console.log(`  [${id}] ${timeline[timeline.length - 1].start.toFixed(2)} → ${end.toFixed(2)}`);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: EXE,
    headless: true,
    args: ["--force-device-scale-factor=1", "--hide-scrollbars"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: OUT_DIR, size: { width: 1920, height: 1080 } },
  });

  // animated cursor overlay (dot + ring + click ripple)
  await ctx.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = `
      #__cur-dot{position:fixed;width:14px;height:14px;border-radius:50%;
        background:rgba(180,60,20,.95);border:2.5px solid #fff;z-index:2147483646;
        pointer-events:none;transform:translate(-50%,-50%);left:-40px;top:-40px;
        box-shadow:0 1px 6px rgba(0,0,0,.35)}
      #__cur-ring{position:fixed;width:34px;height:34px;border-radius:50%;
        border:2px solid rgba(180,60,20,.55);z-index:2147483645;pointer-events:none;
        transform:translate(-50%,-50%);left:-60px;top:-60px;transition:width .12s,height .12s}
      .__cur-ripple{position:fixed;border-radius:50%;border:3px solid rgba(180,60,20,.8);
        z-index:2147483647;pointer-events:none;transform:translate(-50%,-50%);
        animation:__rip .55s ease-out forwards}
      @keyframes __rip{from{width:12px;height:12px;opacity:.95}to{width:74px;height:74px;opacity:0}}
    `;
    document.addEventListener("DOMContentLoaded", () => {
      document.head.appendChild(style);
      const dot = document.createElement("div"); dot.id = "__cur-dot";
      const ring = document.createElement("div"); ring.id = "__cur-ring";
      document.body.appendChild(dot); document.body.appendChild(ring);
      let rx = -60, ry = -60, tx = -60, ty = -60;
      addEventListener("mousemove", (e) => {
        tx = e.clientX; ty = e.clientY;
        dot.style.left = tx + "px"; dot.style.top = ty + "px";
      }, true);
      (function loop() {
        rx += (tx - rx) * 0.28; ry += (ty - ry) * 0.28;
        ring.style.left = rx + "px"; ring.style.top = ry + "px";
        requestAnimationFrame(loop);
      })();
      addEventListener("mousedown", (e) => {
        const r = document.createElement("div");
        r.className = "__cur-ripple";
        r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
        document.body.appendChild(r);
        setTimeout(() => r.remove(), 600);
      }, true);
    });
  });

  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/?event=waicy", { waitUntil: "networkidle" });
  await sleep(1200);

  // ---------- d01: hero / onboarding ----------
  await sleep(2200);
  await humanMove(page, 900, 640); await sleep(400);
  await humanMove(page, 1100, 700); await sleep(500);
  await hoverClick(page, page.getByText("English", { exact: true }).first(), 500);
  await sleep(1600);
  mark("d01_intro");

  // ---------- d02: library ----------
  await hoverClick(page, page.getByRole("button", { name: "Start", exact: true }), 600);
  await sleep(2000);
  await slowScroll(page, 0, 900, 3600);
  await sleep(700);
  await slowScroll(page, 900, 200, 2600);
  await sleep(600);
  mark("d02_library");

// ---------- d03: open text + mark evidence (s4) ----------
  await hoverClick(page, page.getByRole("button", { name: "Start text", exact: true }).first(), 900);
  await sleep(2200);
  // click the s4 sentence with verification (gloss/miss retries)
  const evidenceCount = () =>
    page.evaluate(() => {
      const el = [...document.querySelectorAll("*")].find(
        (e) => (e.textContent || "").trim().startsWith("Evidence:") && e.children.length <= 2
      );
      return el ? Number((el.textContent || "").replace(/\D+/g, "") || 0) : -1;
    });
  {
    const loc = page.getByText("In 2005, the Kokaral dam was built", { exact: false }).first();
    await loc.waitFor({ state: "visible", timeout: 8000 });
    await loc.scrollIntoViewIfNeeded();
    for (let a = 0; a < 3; a++) {
      if (await page.getByRole("button", { name: "To the answer", exact: true }).count()) break;
      const box = await loc.boundingBox();
      if (!box) break;
      await humanMove(page, box.x + box.width / 2, box.y + box.height / 2);
      await sleep(180);
      try {
        await loc.click({ timeout: 6000 }); // default position (verified hit)
      } catch {
        // keyboard fallback: the span is role=button, Enter toggles it
        try {
          await loc.focus();
          await page.keyboard.press("Enter");
        } catch { /* give up this attempt */ }
      }
      await sleep(650);
    }
  }
  await sleep(2200);
  mark("d03_evidence");

  // ---------- d04: to the answer + confidence ----------
  await hoverClick(page, page.getByRole("button", { name: "To the answer", exact: true }), 500);
  await sleep(1600);
  await hoverClick(page, page.getByRole("radio", { name: "Sure", exact: true }), 600);
  await sleep(2200);
  mark("d04_answer");

  // ---------- d05: wrong pick -> trap card ----------
  await hoverClick(page, page.getByRole("radio", { name: "In 1960", exact: true }), 600);
  await sleep(1300);
  await hoverClick(page, page.getByRole("button", { name: "Check", exact: true }), 500);
  await sleep(3200); // trap card
  await slowScroll(page, 0, 260, 1800);
  await sleep(2400);
  mark("d05_wrong");

  // ---------- d06: hint ladder ----------
  for (let i = 0; i < 3; i++) {
    const done = await page
      .getByRole("button", { name: /\(3\/3\)/ })
      .count()
      .then((n) => n > 0)
      .catch(() => true);
    if (done) break;
    await hoverClick(page, page.getByRole("button", { name: /^Hint/ }).first(), 700 + i * 300);
    await sleep(2100);
  }
  await sleep(1500);
  mark("d06_hints");

  // ---------- d07: correct answer + reason + stamp ----------
  await hoverClick(page, page.getByRole("radio", { name: "In 2005", exact: true }), 500);
  await sleep(1200);
  await hoverClick(page, page.getByRole("button", { name: "Check", exact: true }), 400);
  await sleep(2400); // reason step appears
  await hoverClick(
    page,
    page.getByText("The text directly says", { exact: false }).first(),
    800
  );
  await sleep(2600); // stamp
  mark("d07_prove");

  // ---------- d08: airplane mode ----------
  await hoverClick(page, page.getByRole("button", { name: /Airplane mode is off/i }), 400);
  await sleep(2600);
  await hoverClick(page, page.getByRole("button", { name: "Back", exact: true }), 400);
  await sleep(1800);
  // open another text offline to prove it works
  const starts = page.getByRole("button", { name: "Start text", exact: true });
  if (await starts.nth(1).isVisible().catch(() => false)) {
    await hoverClick(page, starts.nth(1), 700);
    await sleep(2200);
    await hoverClick(page, page.getByRole("button", { name: "Back", exact: true }), 300).catch(() => {});
    await sleep(1000);
  }
  mark("d08_offline");

  // ---------- d09: teacher cockpit ----------
  await hoverClick(page, page.getByRole("button", { name: "For Teachers", exact: true }), 600);
  await sleep(2000);
  await hoverClick(page, page.getByRole("button", { name: /Enable demo class/i }), 700);
  await sleep(2200);
  await slowScroll(page, 0, 800, 3400);
  await sleep(1200);
  await slowScroll(page, 800, 260, 2200);
  await sleep(800);
  mark("d09_teacher");

  // ---------- d09b: agentic AI tutor ----------
  await hoverClick(page, page.getByRole("button", { name: "AI Tutor", exact: true }), 500);
  await sleep(1500);
  await hoverClick(page, page.getByRole("tab", { name: "Agent", exact: true }), 500);
  await sleep(1200);
  const ta = page.locator('textarea[aria-label="Ask the agent…"]');
  if (await ta.count()) {
    await slowType(page, ta.first(), "Search Wikipedia about the Kokaral dam — one fact.");
    await sleep(400);
    const send = page.getByRole("button", { name: "Send", exact: true });
    if (await send.count()) {
      await hoverClick(page, send, 300);
    } else {
      await page.keyboard.press("Enter");
    }
  }
  await sleep(15000); // tool badges + streamed answer
  mark("d09b_agent");

  // ---------- done ----------
  await sleep(700);
  const video = page.video();
  await page.close();
  const rawPath = video ? await video.path() : null;
  await ctx.close();
  await browser.close();

  writeFileSync(`${OUT_DIR}/timeline.json`, JSON.stringify({ t0, timeline }, null, 1));
  console.log("timeline entries:", timeline.length);

  // wait for the webm to be fully flushed, then rename to demo.webm
  if (rawPath) {
    let ok = false;
    for (let i = 0; i < 40; i++) {
      if (existsSync(rawPath)) {
        try {
          const s = statSync(rawPath);
          if (s.size > 1_000_000) { ok = true; break; }
        } catch { /* retry */ }
      }
      await sleep(500);
    }
    if (!ok) throw new Error("webm never flushed: " + rawPath);
    const dest = `${OUT_DIR}/demo.webm`;
    renameSync(rawPath, dest);
    const s = statSync(dest);
    console.log("VIDEO SAVED:", dest, s.size, "bytes");
  } else {
    throw new Error("no video object");
  }
}

main().catch((e) => {
  console.error("RECORD FAILED:", e.message);
  process.exit(1);
});
