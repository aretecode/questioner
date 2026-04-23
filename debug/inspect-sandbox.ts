import { chromium } from "playwright";

const url = process.argv[2];
if (!url) {
  console.error("Usage: bun debug/inspect-sandbox.ts <url>");
  process.exit(1);
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on("console", (msg) => {
  console.log(`[console:${msg.type()}] ${msg.text()}`);
});
page.on("pageerror", (error) => {
  console.log(`[pageerror] ${error.stack || error.message}`);
});
page.on("requestfailed", (request) => {
  console.log(
    `[requestfailed] ${request.method()} ${request.url()} :: ${request.failure()?.errorText ?? "unknown"}`,
  );
});
page.on("response", async (response) => {
  const url = response.url();
  if (
    url.includes("questioner") ||
    url.includes("widget") ||
    url.includes("oaiusercontent") ||
    url.includes("questioner.dev")
  ) {
    console.log(`[response] ${response.status()} ${url}`);
  }
});

await page.goto(url, { waitUntil: "load", timeout: 30000 });
await page.waitForTimeout(5000);
console.log(`[title] ${await page.title()}`);
console.log(
  `[body-length] ${(await page.locator("body").textContent())?.length ?? 0}`,
);
await page.screenshot({
  path: "/tmp/questioner-sandbox.png",
  fullPage: true,
});
console.log("[screenshot] /tmp/questioner-sandbox.png");
await browser.close();
