import type { ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";

import {
  buildHealthPayload,
  createStaticRouteResponse,
  resolveWidgetDomain,
  writeHeadResponseToNode,
} from "../src/http-routing";
import { createPublicAssetResponse } from "../src/static-site";

function expectResponse(response: Response | null, label: string) {
  expect(response).not.toBeNull();
  if (!response) {
    throw new Error(`Expected ${label} response.`);
  }
  return response;
}

describe("http routing helpers", () => {
  it("returns the stable health payload", () => {
    expect(buildHealthPayload()).toEqual({
      ok: true,
      name: "questioner",
      version: "1.0.0",
    });
  });

  it("serves the MCP preflight response with the required CORS headers", () => {
    const response = expectResponse(
      createStaticRouteResponse({
        method: "OPTIONS",
        pathname: "/mcp",
      }),
      "MCP preflight",
    );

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
    const healthResponse = expectResponse(
      createStaticRouteResponse({
        method: "GET",
        pathname: "/health",
      }),
      "health",
    );

    expect(await healthResponse.json()).toEqual(buildHealthPayload());
    expect(healthResponse.headers.get("X-Robots-Tag")).toContain("noindex");
  });

  it("serves an indexable static robots.txt response", async () => {
    const robotsResponse = expectResponse(
      createPublicAssetResponse("/robots.txt"),
      "robots.txt",
    );

    expect(robotsResponse.status).toBe(200);
    expect(await robotsResponse.text()).toContain(
      "Sitemap: https://questioner.dev/sitemap.xml",
    );
    expect(robotsResponse.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("serves the public sitemap through the static route map", async () => {
    const sitemapResponse = expectResponse(
      createPublicAssetResponse("/sitemap.xml"),
      "sitemap.xml",
    );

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
    expect(sitemap).toContain(
      "<loc>https://questioner.dev/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps.json</loc>",
    );
  });

  it("serves the OpenAI Apps domain verification challenge", async () => {
    const challengeResponse = expectResponse(
      createPublicAssetResponse("/.well-known/openai-apps-challenge"),
      "OpenAI Apps challenge",
    );

    expect(challengeResponse.status).toBe(200);
    expect(challengeResponse.headers.get("content-type")).toContain(
      "text/plain",
    );
    expect((await challengeResponse.text()).trim()).toBe(
      "dnNitgC16kaI2CFRk-X-lrklfjGObHqQ9Gol0vCLj-I",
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
    const response = expectResponse(
      createPublicAssetResponse("/privacy-policy"),
      "privacy policy",
    );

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
    const response = expectResponse(
      createPublicAssetResponse("/terms-of-use"),
      "terms of use",
    );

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
    const response = expectResponse(createPublicAssetResponse("/"), "homepage");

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
    expect(html).toContain("/privacy-policy");
    expect(html).toContain("/terms-of-use");
    expect(html).toContain("github.com/aretecode/questioner/issues");
    expect(html).not.toContain("noindex");
  });

  it("serves the first-free ChatGPT app data catalog and artifacts", async () => {
    const response = expectResponse(
      createPublicAssetResponse("/datacatalog/first-free-chatgpt-app"),
      "data catalog",
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");

    const html = await response.text();
    expect(html).toContain("First Free Open-Source ChatGPT App");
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

    const artifactResponse = expectResponse(
      createPublicAssetResponse(
        "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps.json",
      ),
      "data catalog artifact",
    );

    expect(artifactResponse.status).toBe(200);
    expect(artifactResponse.headers.get("content-type")).toContain(
      "application/json",
    );
    const artifactJson = await artifactResponse.json();

    expect(Array.isArray(artifactJson)).toBe(true);
    expect(artifactJson).toHaveLength(155);
    expect(artifactJson[0]).toMatchObject({
      description: "AbhiBus",
      label: "AbhiBusFind Buses",
    });

    expect(
      createPublicAssetResponse(
        "/datacatalog/first-free-chatgpt-app/artifacts/chatgpt-apps-lifestyle.html",
      ),
    ).toBeNull();
    expect(
      createPublicAssetResponse(
        "/datacatalog/first-free-chatgpt-app/artifacts/chatgpt-apps-productivity.html",
      ),
    ).toBeNull();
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
      nodeResponse as unknown as ServerResponse,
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
