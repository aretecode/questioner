import { describe, expect, it } from "vitest";

import {
  buildHealthPayload,
  createStaticRouteResponse,
  resolveWidgetDomain,
} from "../src/http-routing";
import { createPublicAssetResponse } from "../src/static-site";

describe("http routing helpers", () => {
  it("returns the stable health payload", () => {
    expect(buildHealthPayload()).toEqual({
      ok: true,
      name: "questioner",
      version: "0.2.7",
    });
  });

  it("serves the MCP preflight response with the required CORS headers", () => {
    const response = createStaticRouteResponse({
      method: "OPTIONS",
      pathname: "/mcp",
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "default-src 'none'",
    );
    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(response.headers.get("Access-Control-Allow-Methods")).toContain(
      "POST",
    );
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain(
      "mcp-session-id",
    );
    expect(response.headers.get("Vary")).toContain("Accept");
  });

  it("returns the health JSON response on the canonical health route", async () => {
    const healthResponse = createStaticRouteResponse({
      method: "GET",
      pathname: "/health",
    });

    expect(await healthResponse.json()).toEqual(buildHealthPayload());
    expect(healthResponse.headers.get("X-Robots-Tag")).toContain("noindex");
  });

  it("serves a disallow-all static robots.txt response", async () => {
    const robotsResponse = createPublicAssetResponse("/robots.txt");

    expect(robotsResponse.status).toBe(200);
    expect(await robotsResponse.text()).toBe("User-agent: *\nDisallow: /\n");
    expect(robotsResponse.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("serves static OAuth well-known metadata without using a function", async () => {
    const authorizationServerResponse = createPublicAssetResponse(
      "/.well-known/oauth-authorization-server",
    );
    const protectedResourceResponse = createPublicAssetResponse(
      "/.well-known/oauth-protected-resource",
    );

    expect(authorizationServerResponse.status).toBe(200);
    expect(protectedResourceResponse.status).toBe(200);
    expect(authorizationServerResponse.headers.get("content-type")).toContain(
      "application/json",
    );
    expect(protectedResourceResponse.headers.get("content-type")).toContain(
      "application/json",
    );

    expect(await authorizationServerResponse.json()).toMatchObject({
      authorization_required: false,
    });
    expect(await protectedResourceResponse.json()).toMatchObject({
      resource: "https://questioner.dev/mcp",
      authorization_required: false,
    });
  });

  it("serves the public privacy policy page from static assets", async () => {
    const response = createPublicAssetResponse("/privacy-policy");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "style-src 'self'",
    );

    const html = await response.text();
    expect(html).toContain("Privacy Policy");
    expect(html).toContain("Questioner");
    expect(html).toContain("github.com/aretecode/questioner/issues");
  });

  it("serves the public terms of use page from static assets", async () => {
    const response = createPublicAssetResponse("/terms-of-use");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "style-src 'self'",
    );

    const html = await response.text();
    expect(html).toContain("Terms of Use");
    expect(html).toContain("Questioner");
    expect(html).toContain("github.com/aretecode/questioner/issues");
  });

  it("serves the public submission landing page from static assets", async () => {
    const response = createPublicAssetResponse("/");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "style-src 'self'",
    );

    const html = await response.text();
    expect(html).toContain("Questioner");
    expect(html).toContain("Interactive plan and question mode");
    expect(html).toContain("/privacy-policy");
    expect(html).toContain("/terms-of-use");
  });

  it("prefers the explicit widget domain and otherwise falls back to the https origin", () => {
    expect(
      resolveWidgetDomain({
        env: {
          QUESTIONER_APP_DOMAIN: "https://questioner.dev",
        },
        requestUrl: new URL("https://ignored.example.com/mcp"),
      }),
    ).toBe("https://questioner.dev");

    expect(
      resolveWidgetDomain({
        env: {},
        requestUrl: new URL("https://questioner.dev/mcp"),
      }),
    ).toBe("https://questioner.dev");

    expect(
      resolveWidgetDomain({
        env: {},
        requestUrl: new URL("http://localhost:8787/mcp"),
      }),
    ).toBeUndefined();
  });
});
