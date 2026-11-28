// Explore reading flow: card titles + question runner (video-build/explore3.ts)
import { chromium } from "playwright-core";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;

async function dumpBtns(page, label, max = 40) {
  const btns = await page.evaluate((max) => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 30 && r.height > 16;
    };
    return [...document.querySelectorAll("button, [role=tab], [role=switch]")]
      .filter(vis)
      .map((b) => {
        const t = (b.getAttribute("aria-label") || b.textContent || "").trim().slice(0, 60);
        const r = b.getBoundingClientRect();
        return `${Math.round(r.x)},${Math.round(r.y)} | ${t}`;
      })
      .slice(0, max);
  }, max);
  console.log(`\n===== ${label} =====`);
  btns.forEach((b) => console.log("  ", b));
}

async function main() {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/?event=waicy", { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  await page.getByText("English", { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(1600);

  // find card titles near "Start text" buttons
  const cards = await page.evaluate(() => {
    const starts = [...document.querySelectorAll("button")].filter(
      (b) => (b.textContent || "").trim() === "Start text"
    );
    return starts.map((b, i) => {
      let el = b;
      for (let k = 0; k < 6 && el.parentElement; k++) {
        el = el.parentElement;
        const h = el.querySelector("h3, h4, h2, .font-bold");
        if (h && (h.textContent || "").trim().length > 3) {
          return { i, title: (h.textContent || "").trim().slice(0, 70) };
        }
      }
      return { i, title: "?" };
    });
  });
  console.log("== texts in library ==");
  cards.forEach((c) => console.log(`  [${c.i}] ${c.title}`));

  // open a specific text (Aral Sea) by index
  const aral = cards.find((c) => /aral/i.test(c.title));
  const idx = aral ? aral.i : 0;
  console.log("opening card", idx, aral?.title);
  const startBtns = page.getByRole("button", { name: "Start text", exact: true });
  await startBtns.nth(idx).click();
  await page.waitForTimeout(2000);
  await dumpBtns(page, "TEXT OPENED");

  // dump sentence-like clickable elements (evidence marking)
  const sents = await page.evaluate(() =>
    [...document.querySelectorAll("p, span, div")]
      .map((e) => ({ t: (e.textContent || "").trim(), cls: e.className?.toString?.().slice(0, 40) || "" }))
      .filter((e) => e.t.length > 30 && e.t.length < 220 && e.t.split(" ").length > 6)
      .slice(0, 12)
      .map((e) => e.t.slice(0, 100))
  );
  console.log("\n== paragraphs ==");
  sents.forEach((s) => console.log("  P:", s));

  await page.screenshot({ path: "video-build/explore_text.png" });
  await browser.close();
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
