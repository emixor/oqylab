// Deep exploration: reading flow, tutor, teacher, airplane (video-build/explore2.ts)
import { chromium } from "playwright-core";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;

async function dump(page, label, maxBtns = 45) {
  const info = await page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 30 && r.height > 16;
    };
    const btns = [...document.querySelectorAll("button, [role=tab], a, [role=switch], [role=checkbox]")]
      .filter(vis)
      .map((b) => {
        const t = (b.getAttribute("aria-label") || b.textContent || "").trim().slice(0, 55);
        const r = b.getBoundingClientRect();
        return `${Math.round(r.x)},${Math.round(r.y)} ${t}`;
      })
      .filter((t) => t.split(" ").length < 12)
      .slice(0, maxBtns);
    const cards = [...document.querySelectorAll("h3, h4, [class*=card] p, [class*=title]")]
      .filter(vis)
      .map((h) => (h.textContent || "").trim().slice(0, 70))
      .filter(Boolean)
      .slice(0, 30);
    return { btns, cards };
  });
  console.log(`\n===== ${label} =====`);
  info.btns.forEach((b) => console.log("  BTN", b));
  console.log("  -- texts:");
  [...new Set(info.cards)].slice(0, 24).forEach((c) => console.log("   ", c));
}

async function main() {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/?event=waicy", { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);
  // onboarding: English + grade 7 + Start
  await page.getByText("English", { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(1600);

  // library cards
  const cards = await page.evaluate(() =>
    [...document.querySelectorAll("button")]
      .map((b) => ({ t: (b.textContent || "").trim(), r: b.getBoundingClientRect() }))
      .filter((b) => b.t.length > 0 && b.r.width > 100)
      .map((b) => b.t.slice(0, 90))
  );
  console.log("== library texts ==");
  cards.slice(0, 40).forEach((c) => console.log("  CARD:", c));

  await browser.close();
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
