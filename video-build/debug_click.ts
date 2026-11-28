// Debug the evidence click (video-build/debug_click.ts)
import { chromium } from "playwright-core";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERR:", m.text().slice(0, 160)); });
  await page.goto("http://localhost:3000/?event=waicy", { waitUntil: "networkidle" });
  await sleep(1800);
  await page.getByText("English", { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Start text", exact: true }).first().click();
  await sleep(2000);

  // dump the sentence-area DOM
  const info = await page.evaluate(() => {
    const spans = [...document.querySelectorAll("span, p, div")]
      .filter((e) => {
        const t = (e.textContent || "").trim();
        return t.includes("Kokaral dam was built");
      })
      .slice(0, 6)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return {
          tag: e.tagName, cls: (e.className || "").toString().slice(0, 60),
          nkids: e.children.length, text: (e.textContent || "").trim().slice(0, 50),
          x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
        };
      });
    const ev = [...document.querySelectorAll("*")]
      .map((e) => (e.textContent || "").trim())
      .filter((t) => /^Evidence/i.test(t))
      .slice(0, 4);
    return { spans, ev };
  });
  console.log("PILL:", JSON.stringify(info.ev));
  info.spans.forEach((s) => console.log("SPAN:", JSON.stringify(s)));

  // try clicking the innermost Kokaral element at several positions
  const loc = page.getByText("In 2005, the Kokaral dam was built", { exact: false }).first();
  const box = await loc.boundingBox();
  console.log("bbox:", JSON.stringify(box));
  for (const [fx, fy] of [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5]] as const) {
    await page.mouse.wheel(0, 0);
    const b = await loc.boundingBox();
    if (b.y < 220) { await page.mouse.wheel(0, 200); await sleep(300); }
    const b2 = await loc.boundingBox();
    await page.mouse.move(b2.x + b2.width * fx, b2.y + b2.height * fy, { steps: 5 });
    await page.mouse.down(); await sleep(70); await page.mouse.up();
    await sleep(700);
    const state = await page.evaluate(() => {
      const ev = [...document.querySelectorAll("*")]
        .map((e) => (e.textContent || "").trim())
        .filter((t) => /^Evidence/i.test(t));
      const gloss = document.querySelector("[role=dialog], .fixed.inset-0");
      const btns = [...document.querySelectorAll("button")].map((b) => (b.textContent || "").trim())
        .filter((t) => /answer|Answer|evidence/i.test(t));
      return { ev: ev.slice(0, 2), gloss: Boolean(gloss), btns: btns.slice(0, 4) };
    });
    console.log(`CLICK ${fx}:`, JSON.stringify(state));
    if (state.btns.some((b) => b.includes("To the answer"))) break;
  }
  await page.screenshot({ path: "video-build/debug_click.png" });
  await browser.close();
}

main().catch((e) => { console.error("DBG FAIL:", e.message); process.exit(1); });
