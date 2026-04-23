import { describe, expect, it } from "vitest";

import { WIDGET_UI_CSP } from "../src/constants";
import { createPublicAssetResponse } from "../src/static-site";

describe("csp configuration", () => {
  it("declares an explicit Apps SDK widget CSP with no external domains", () => {
    expect(WIDGET_UI_CSP).toEqual({
      connectDomains: [],
      resourceDomains: [],
    });
  });

  it("applies strict HTTP security headers to public routes", () => {
    const response = createPublicAssetResponse("/");

    expect(response).not.toBeNull();
    if (!response) {
      throw new Error("Expected homepage response.");
    }

    expect(response.headers.get("Content-Security-Policy")).toBe(
      "default-src 'none'; base-uri 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'none';",
    );
    expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
