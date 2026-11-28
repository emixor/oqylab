// DOM exploration for the live demo recording (video-build/explore.ts)
// Run: bun run video-build/explore.ts
import { chromium } from "playwright-core";

const EXE = `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`;

async function dump(page, label) {
  const info = await page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 40 && r.height > 20 && s.visibility !== "hidden" && s.display !== "none";
    };
    const btns = [...document.querySelectorAll("button, [role=tab], a")]
      .filter(vis)
      .map((b) => (b.getAttribute("role") === "tab" ? "[TAB] " : "") + (b.textContent || "").trim().slice(0, 60))
      .filter((t) => t.length > 0)
      .slice(0, 60);
    const headings = [...document.querySelectorAll("h1,h2,h3")]
      .filter(vis)
      .map((h) => `${h.tagName}: ${(h.textContent || "").trim().slice(0, 80)}`)
      .slice(0, 25);
    return { url: location.href, btns, headings };
  });
  console.log(`\n===== ${label} =====`);
  console.log("URL:", info.url);
  console.log("-- buttons/tabs:");
  info.btns.forEach((b) => console.log("   ", b));
  console.log("-- headings:");
  info.headings.forEach((h) => console.log("   ", h));
}

async function main() {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/?event=waicy", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await dump(page, "HOME (waicy)");

  // try language switch to English if present
  for (const label of ["English", "English"]) {
    const el = page.getByText(label, { exact: true }).first();
    if (await el.count()) {
      await el.click().catch(() => {});
      await page.waitForTimeout(1200);
      break;
    }
  }
  await dump(page, "AFTER English click");

  // screenshot for reference
  await page.screenshot({ path: "video-build/explore_home.png" });

  // try to enter the app (any continue/start button)
  const candidates = ["Continue", "Start", "Begin", "Go", "Далее", "Жалғастыру"];
  for (const c of candidates) {
    const el = page.getByRole("button", { name: c, exact: true });
    if (await el.count()) {
      await el.first().click().catch(() => {});
      await page.waitForTimeout(1500);
      console.log("clicked continue:", c);
      break;
    }
  }
  await dump(page, "MAIN APP");
  await page.screenshot({ path: "video-build/explore_main.png" });

  await browser.close();
}

main().catch((e) => {
  console.error("EXPLORE FAILED:", e.message);
  process.exit(1);
});
