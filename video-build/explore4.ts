// Explore question runner + tutor + teacher (video-build/explore4.ts)
import { chromium } from "playwright-core";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;

async function dumpBtns(page, label, max = 36) {
  const btns = await page.evaluate((max) => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 30 && r.height > 16;
    };
    return [...document.querySelectorAll("button, [role=tab], [role=switch], [role=radio]")]
      .filter(vis)
      .map((b) => {
        const t = (b.getAttribute("aria-label") || b.textContent || "").trim().slice(0, 62);
        return `| ${t}`;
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
  await page.getByRole("button", { name: "Start text", exact: true }).first().click();
  await page.waitForTimeout(1800);

  // 1) mark evidence: click the 1960 sentence
  await page.getByText("In 1960 its area was 68 thousand square kilometers", { exact: false }).first().click();
  await page.waitForTimeout(900);
  await dumpBtns(page, "AFTER EVIDENCE CLICK");

  // 2) continue to answer
  const cont = page.getByRole("button", { name: /Continue|Answer/i }).first();
  if (await cont.count()) {
    await cont.click();
    await page.waitForTimeout(900);
  }
  await dumpBtns(page, "ANSWER STEP");
  await page.screenshot({ path: "video-build/explore_answer.png" });

  // dump answer options text
  const opts = await page.evaluate(() =>
    [...document.querySelectorAll("button, label, [role=radio]")]
      .map((b) => (b.textContent || "").trim())
      .filter((t) => t.length > 8 && t.length < 120)
      .slice(0, 20)
  );
  console.log("\n== option-ish texts ==");
  opts.forEach((o) => console.log("  O:", o.slice(0, 90)));

  await browser.close();
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
