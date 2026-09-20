const path = require("path");
const { chromium } = require("playwright");

const dir = __dirname;
const pageUrl = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");

async function main() {
  const browser = await chromium.launch({ channel: "msedge" });

  const cardPage = await browser.newPage({
    viewport: { width: 1700, height: 1180 },
    deviceScaleFactor: 2,
  });
  await cardPage.goto(pageUrl);
  await cardPage.evaluate(() => document.fonts.ready);
  await cardPage.waitForTimeout(250);

  await cardPage.locator("#card-front").screenshot({
    path: path.join(dir, "recipe-card-front.png"),
  });
  await cardPage.locator("#card-back").screenshot({
    path: path.join(dir, "recipe-card-back.png"),
  });

  const previewPage = await browser.newPage({
    viewport: { width: 1700, height: 1180 },
    deviceScaleFactor: 1,
  });
  await previewPage.goto(pageUrl);
  await previewPage.evaluate(() => document.fonts.ready);
  await previewPage.waitForTimeout(250);
  await previewPage.screenshot({
    path: path.join(dir, "recipe-card-preview.png"),
    fullPage: true,
  });

  await browser.close();
  console.log("Exported recipe card front, back, and preview.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
