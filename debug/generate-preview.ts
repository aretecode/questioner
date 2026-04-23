import { resolve } from "node:path";

import { createWidgetPreviewHtml } from "../src/widget-preview";

const args = new Set(process.argv.slice(2));
const delayedGlobals = args.has("--delayed-globals");
const outputPath = resolve(
  process.cwd(),
  delayedGlobals
    ? "debug/questioner-preview-delayed.html"
    : "debug/questioner-preview.html",
);

await Bun.write(outputPath, await createWidgetPreviewHtml({ delayedGlobals }));

console.log(outputPath);
