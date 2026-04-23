import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Plugin, Rollup } from "vite";
import { defineConfig } from "vite";

const widgetTemplate = readFileSync(
  resolve(import.meta.dirname, "public/questioner-widget.template.html"),
  "utf8",
);
const generatedWidgetModulePath = resolve(
  import.meta.dirname,
  "src/generated/widget-html.generated.ts",
);

function emitWidgetHtmlAsset(): Plugin {
  return {
    name: "emit-questioner-widget-html",
    async writeBundle(options: Rollup.NormalizedOutputOptions) {
      const outputDir =
        options.dir ?? resolve(import.meta.dirname, "widget-build");
      const widgetStyle = readFileSync(
        resolve(outputDir, "questioner-widget.css"),
        "utf8",
      );
      const widgetScript = readFileSync(
        resolve(outputDir, "questioner-widget.js"),
        "utf8",
      );
      const widgetHtml = widgetTemplate
        .replace("__QUESTIONER_WIDGET_STYLE_PLACEHOLDER__", widgetStyle)
        .replace("__QUESTIONER_WIDGET_SCRIPT_PLACEHOLDER__", widgetScript);

      await mkdir(dirname(generatedWidgetModulePath), { recursive: true });

      await Promise.all([
        writeFile(resolve(outputDir, "questioner-widget.html"), widgetHtml),
        writeFile(
          generatedWidgetModulePath,
          `export const WIDGET_HTML = ${JSON.stringify(widgetHtml)};\n`,
        ),
      ]);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), emitWidgetHtmlAsset()],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env": JSON.stringify({ NODE_ENV: "production" }),
  },
  build: {
    outDir: resolve(import.meta.dirname, "widget-build"),
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: resolve(import.meta.dirname, "src/widget/main.tsx"),
      formats: ["es"],
      fileName: () => "questioner-widget.js",
    },
    rollupOptions: {
      output: {
        assetFileNames: "questioner-widget.[ext]",
      },
    },
  },
});
