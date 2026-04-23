import { describe, expect, it } from "vitest";

import { buildToolMeta } from "../src/create-questioner-server";

describe("tool metadata", () => {
  it("includes the widget template only for render-capable tools", () => {
    const visibleToolMeta = buildToolMeta({
      resourceUri: "ui://questioner/widget-v2.html",
      visibility: ["model"],
      invoking: "Preparing questioner…",
      invoked: "Questioner ready",
    });
    const hiddenAppToolMeta = buildToolMeta({
      resourceUri: "ui://questioner/widget-v2.html",
      visibility: ["app"],
      invoking: "Validating answers…",
      invoked: "Answers recorded",
      includeTemplate: false,
    });

    expect(visibleToolMeta.ui.resourceUri).toBe(
      "ui://questioner/widget-v2.html",
    );
    expect(visibleToolMeta["openai/outputTemplate"]).toBe(
      "ui://questioner/widget-v2.html",
    );

    expect(hiddenAppToolMeta.ui).toEqual({
      visibility: ["app"],
    });
    expect(hiddenAppToolMeta["openai/outputTemplate"]).toBeUndefined();
  });
});
