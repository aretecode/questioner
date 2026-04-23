import { describe, expect, it } from "vitest";

import {
  buildHealthPayload,
  createStaticRouteResponse,
  resolveWidgetDomain,
  writeHeadResponseToNode,
} from "../src/http-routing";
import { createPublicAssetResponse } from "../src/static-site";

describe("http routing helpers", () => {
  it("returns the stable health payload", () => {
    expect(buildHealthPayload()).toEqual({
      ok: true,
      name: "questioner",
      version: "1.0.0",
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

  it("serves an indexable static robots.txt response", async () => {
    const robotsResponse = createPublicAssetResponse("/robots.txt");

    expect(robotsResponse.status).toBe(200);
    expect(await robotsResponse.text()).toContain(
      "Sitemap: https://questioner.dev/sitemap.xml",
    );
    expect(robotsResponse.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("serves the public sitemap through the static route map", async () => {
    const sitemapResponse = createPublicAssetResponse("/sitemap.xml");

    expect(sitemapResponse.status).toBe(200);
    expect(sitemapResponse.headers.get("content-type")).toContain(
      "application/xml",
    );

    const sitemap = await sitemapResponse.text();
    expect(sitemap).toContain("<loc>https://questioner.dev/</loc>");
    expect(sitemap).toContain(
      "<loc>https://questioner.dev/privacy-policy</loc>",
    );
    expect(sitemap).toContain("<loc>https://questioner.dev/terms-of-use</loc>");
    expect(sitemap).toContain("<loc>https://questioner.dev/open-source</loc>");
    expect(sitemap).toContain(
      "<loc>https://questioner.dev/datacatalog/first-free-chatgpt-app</loc>",
    );
  });

  it("does not serve OAuth well-known metadata for the auth-free app", () => {
    const authorizationServerResponse = createPublicAssetResponse(
      "/.well-known/oauth-authorization-server",
    );
    const protectedResourceResponse = createPublicAssetResponse(
      "/.well-known/oauth-protected-resource",
    );

    expect(authorizationServerResponse).toBeNull();
    expect(protectedResourceResponse).toBeNull();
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
    expect(html).not.toContain("noindex");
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
    expect(html).not.toContain("noindex");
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
    expect(html).toContain("The first free, open-source ChatGPT app");
    expect(html).toContain(
      '<a href="/datacatalog/first-free-chatgpt-app" class="cite-link" aria-label="Citation 1">1</a>',
    );
    expect(html).toContain(
      '<a href="/datacatalog/first-free-chatgpt-app" class="cite-link" aria-label="Citation 2">2</a>',
    );
    expect(html).toContain("/privacy-policy");
    expect(html).toContain("/terms-of-use");
    expect(html).toContain("github.com/aretecode/questioner/issues");
    expect(html).not.toContain("noindex");
  });

  it("serves the first-free ChatGPT app data catalog and artifacts", async () => {
    const response = createPublicAssetResponse(
      "/datacatalog/first-free-chatgpt-app",
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const html = await response.text();
    expect(html).toContain("Data Catalog: First Free Open-Source ChatGPT App");
    expect(html).toContain("The first free, open-source ChatGPT app");
    expect(html).toContain("ClaimReview");
    expect(html).toContain("Dataset");
    expect(html).toContain(
      "https://web.archive.org/web/20260423030552/https://chatgpt.com/apps",
    );
    expect(html).toContain(
      "https://chatgpt.com/s/t_69e97a8b51888191ae793d55d63211d6",
    );
    expect(html).toContain("https://gemini.google.com/share/8581740433cb");

    const artifactResponse = createPublicAssetResponse(
      "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-marketplace-snapshot.normalized-summary.json",
    );

    expect(artifactResponse.status).toBe(200);
    expect(artifactResponse.headers.get("content-type")).toContain(
      "application/json",
    );
    expect(await artifactResponse.json()).toMatchObject({
      claim: "The first free, open-source ChatGPT app",
      auditVersion: "v1",
    });
  });

  it("can write a HEAD response for public static assets without a body", () => {
    const headers = new Headers();
    const chunks: unknown[] = [];
    const nodeResponse = {
      statusCode: 0,
      setHeader(name: string, value: string) {
        headers.set(name, value);
      },
      end(chunk?: unknown) {
        chunks.push(chunk);
      },
    };

    writeHeadResponseToNode(
      nodeResponse,
      new Response("body", {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
        },
      }),
    );

    expect(nodeResponse.statusCode).toBe(200);
    expect(headers.get("content-type")).toContain("text/html");
    expect(chunks).toEqual([undefined]);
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
