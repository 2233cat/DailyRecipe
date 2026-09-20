const path = require("path");
const { chromium } = require("playwright");

const dir = __dirname;
const pageUrl = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");

async function main() {
  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({
    viewport: { width: 3200, height: 1200 },
    deviceScaleFactor: 2,
  });

  await page.goto(pageUrl);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);

  await page.locator("#card-front").screenshot({
    path: path.join(dir, "recipe-card-front-v2.png"),
  });
  await page.locator("#card-back").screenshot({
    path: path.join(dir, "recipe-card-back-v2.png"),
  });
  await page.locator(".export-board").screenshot({
    path: path.join(dir, "recipe-card-preview-v2.png"),
  });

  await page.setViewportSize({ width: 2400, height: 1600 });
  await page.evaluate(() => {
    document.body.classList.remove("export-mode");
    window.setDeckSide("card-front");
  });
  await page.waitForTimeout(250);
  await page.locator("#deck").screenshot({
    path: path.join(dir, "recipe-card-deck-front-v2.png"),
  });

  await page.evaluate(() => window.setDeckSide("card-back"));
  await page.waitForTimeout(150);
  await page.locator("#deck").screenshot({
    path: path.join(dir, "recipe-card-deck-back-v2.png"),
  });

  await browser.close();
  console.log("Exported V2 recipe cards, preview, and deck scenes.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
