import { chromium } from "playwright";

const url = process.argv[2];

if (!url) {
  console.error("Usage: bun debug/inspect-web-sandbox.ts <url>");
  process.exit(1);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

page.on("console", (message) => {
  console.log(`[console:${message.type()}] ${message.text()}`);
});

page.on("pageerror", (error) => {
  console.log(`[pageerror] ${error.stack || error.message}`);
});

page.on("requestfailed", (request) => {
  console.log(
    `[requestfailed] ${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? "unknown"}`,
  );
});

page.on("response", (response) => {
  const responseUrl = response.url();

  if (
    responseUrl.includes("oaiusercontent.com") ||
    responseUrl.includes("questioner.dev") ||
    responseUrl.includes("widget")
  ) {
    console.log(`[response] ${response.status()} ${responseUrl}`);
  }
});

await page.goto(url, { waitUntil: "load", timeout: 30_000 });
await page.waitForTimeout(5_000);

const bodyText = await page.locator("body").textContent();

console.log(`[title] ${await page.title()}`);
console.log(`[body-length] ${bodyText?.length ?? 0}`);
console.log(
  `[body-text] ${JSON.stringify((bodyText ?? "").trim().slice(0, 500))}`,
);

const screenshotPath = "/tmp/questioner-web-sandbox.png";
await page.screenshot({ path: screenshotPath, fullPage: true });
console.log(`[screenshot] ${screenshotPath}`);

await browser.close();
