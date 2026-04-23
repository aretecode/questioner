import { describe, expect, it } from "vitest";

import { createWidgetPreviewHtml } from "../src/widget-preview";

describe("widget preview html", () => {
  it("embeds sample tool output for local UI previews", async () => {
    const html = await createWidgetPreviewHtml();

    expect(html).toContain("window.openai = {");
    expect(html).toContain('"questionnaireId":"widget-preview"');
    expect(html).toContain("Core importer");
  });

  it("can simulate delayed globals for host-timing debugging", async () => {
    const html = await createWidgetPreviewHtml({ delayedGlobals: true });

    expect(html).toContain("setTimeout(() => {");
    expect(html).toContain("window.openai.toolOutput =");
  });
});
