import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { test } from "@playwright/test";

import { createWidgetPreviewHtml } from "../src/widget-preview";

const DEBUG_DIR = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = dirname(DEBUG_DIR);
const PREVIEW_PATH = join(DEBUG_DIR, "questioner-preview.html");
const OUTPUT_DIR = join(PACKAGE_ROOT, "meta");
const PREVIEW_URL = pathToFileURL(PREVIEW_PATH).href;

await mkdir(OUTPUT_DIR, { recursive: true });
await writeFile(PREVIEW_PATH, await createWidgetPreviewHtml());

async function waitForWidget(page) {
  await page.goto(PREVIEW_URL, { waitUntil: "networkidle" });
  await page.locator('[data-testid="questionnaire-shell"]').waitFor({
    state: "visible",
  });
}

async function screenshotLocator(page, selector, path) {
  await page.locator(selector).screenshot({
    path,
    animations: "disabled",
  });
}

test("capture questionnaire widget states", async ({ page }) => {
  await waitForWidget(page);

  await screenshotLocator(
    page,
    '[data-testid="questionnaire-shell"]',
    `${OUTPUT_DIR}/01-initial.png`,
  );

  await page.hover(
    '[data-testid="tooltip-button-core_deliverable-core_importer"]',
  );
  await page.locator('[data-testid="questionnaire-tooltip"]').waitFor();
  await screenshotLocator(
    page,
    '[data-testid="questionnaire-shell"]',
    `${OUTPUT_DIR}/02-tooltip-hover.png`,
  );

  await page
    .getByTestId("option-button-core_deliverable-core_importer")
    .click();
  await screenshotLocator(
    page,
    '[data-testid="questionnaire-shell"]',
    `${OUTPUT_DIR}/03-auto-advanced.png`,
  );

  await waitForWidget(page);
  const customInput = page.getByTestId("custom-input-core_deliverable");
  await customInput.waitFor();
  await customInput.click();
  await customInput.fill("Something narrower");
  await customInput.hover();
  await screenshotLocator(
    page,
    '[data-testid="questionnaire-shell"]',
    `${OUTPUT_DIR}/04-other-input.png`,
  );

  await customInput.press("Enter");
  await screenshotLocator(
    page,
    '[data-testid="questionnaire-shell"]',
    `${OUTPUT_DIR}/05-enter-advanced.png`,
  );

  await page.getByTestId("questionnaire-dismiss").click();
  await page
    .locator('[data-testid="questionnaire-cancel-confirmation"]')
    .waitFor();
  await screenshotLocator(
    page,
    '[data-testid="questionnaire-cancel-confirmation"]',
    `${OUTPUT_DIR}/06-cancel-confirmation.png`,
  );
});
