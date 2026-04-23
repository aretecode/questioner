import { Buffer } from "node:buffer";
import type { IncomingMessage, ServerResponse } from "node:http";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { APP_NAME, APP_VERSION, MCP_PATH } from "./constants";
import { createQuestionerServer } from "./create-questioner-server";
import { getQuestionnaireTokenSecret } from "./questionnaire-domain";
import { createPublicAssetResponse } from "./static-site";

const MCP_ALLOWED_METHODS = new Set(["POST", "GET", "DELETE"]);
const NO_INDEX_VALUE = "noindex, nofollow, noarchive, nosnippet, noimageindex";
const REVALIDATED_DYNAMIC_CACHE_CONTROL = "private, max-age=0, must-revalidate";
const PUBLIC_HEALTH_CACHE_CONTROL =
  "public, max-age=60, stale-while-revalidate=300";
const PUBLIC_PREFLIGHT_CACHE_CONTROL = "public, max-age=300, must-revalidate";
const MCP_VARY_HEADER_VALUE =
  "Accept, Origin, Access-Control-Request-Method, Access-Control-Request-Headers";
const DEFAULT_RESPONSE_HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none';",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": NO_INDEX_VALUE,
};

const MCP_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, mcp-session-id",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

type HeaderValue = string | string[] | undefined;
type LogDetails = Record<string, unknown> & { env?: NodeJS.ProcessEnv };
type NodeRouteOptions = {
  env?: NodeJS.ProcessEnv;
};
type McpRequestOptions = NodeRouteOptions & {
  requestUrl?: URL;
};
type WebMcpRequestOptions = NodeRouteOptions & {
  requestUrl?: URL;
};

function logHttpEvent(event: string, details: LogDetails) {
  const env = details?.env ?? process.env;
  if (
    env.NODE_ENV === "production" &&
    env.QUESTIONER_ENABLE_REQUEST_LOGS !== "1"
  ) {
    return;
  }

  const { env: _env, ...safeDetails } = details ?? {};
  console.info(
    JSON.stringify({
      scope: APP_NAME,
      event,
      timestamp: new Date().toISOString(),
      ...safeDetails,
    }),
  );
}

function sanitizeErrorForLog(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
    };
  }

  return {
    name: "UnknownError",
    message: String(error),
  };
}

function getForwardedHeaderValue(value: HeaderValue) {
  if (Array.isArray(value)) {
    return value[0];
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.split(",")[0]?.trim();

  return trimmed || undefined;
}

export function createNodeRequestUrl(req: IncomingMessage, fallbackPath = "/") {
  const protocol =
    getForwardedHeaderValue(req.headers["x-forwarded-proto"]) ??
    ((req.socket as { encrypted?: boolean }).encrypted ? "https" : "http");
  const host =
    getForwardedHeaderValue(req.headers["x-forwarded-host"]) ??
    getForwardedHeaderValue(req.headers.host) ??
    "localhost";
  const path = req.url || fallbackPath;

  return new URL(path, `${protocol}://${host}`);
}

export function resolveWidgetDomain({
  env = process.env,
  requestUrl,
}: {
  env?: NodeJS.ProcessEnv;
  requestUrl?: URL;
} = {}) {
  const explicitDomain =
    typeof env.QUESTIONER_APP_DOMAIN === "string" &&
    env.QUESTIONER_APP_DOMAIN.trim()
      ? env.QUESTIONER_APP_DOMAIN.trim()
      : undefined;

  if (explicitDomain) {
    return explicitDomain;
  }

  const isHostedRuntime =
    env.NODE_ENV === "production" || typeof env.VERCEL_ENV === "string";

  if (!isHostedRuntime && requestUrl?.protocol === "https:") {
    return requestUrl.origin;
  }

  return undefined;
}

export function buildServerRuntimeOptions({
  env = process.env,
  requestUrl,
}: {
  env?: NodeJS.ProcessEnv;
  requestUrl?: URL;
} = {}) {
  return {
    tokenSecret: getQuestionnaireTokenSecret(env),
    widgetDomain: resolveWidgetDomain({ env, requestUrl }),
  };
}

export function isMcpRoutePath(pathname: string | undefined) {
  return (
    pathname === MCP_PATH ||
    (typeof pathname === "string" && pathname.startsWith(`${MCP_PATH}/`))
  );
}

export function buildHealthPayload() {
  return {
    ok: true,
    name: APP_NAME,
    version: APP_VERSION,
  };
}

function createTextResponse(
  text: string,
  status = 200,
  headers: HeadersInit = {},
) {
  const responseHeaders = new Headers(DEFAULT_RESPONSE_HEADERS);
  responseHeaders.set("Cache-Control", REVALIDATED_DYNAMIC_CACHE_CONTROL);
  responseHeaders.set("content-type", "text/plain; charset=utf-8");
  new Headers(headers).forEach((value: string, key: string) => {
    responseHeaders.set(key, value);
  });

  return new Response(text, {
    status,
    headers: responseHeaders,
  });
}

function createJsonResponse(
  data: unknown,
  status = 200,
  headers: HeadersInit = {},
) {
  const responseHeaders = new Headers(DEFAULT_RESPONSE_HEADERS);
  responseHeaders.set("Cache-Control", REVALIDATED_DYNAMIC_CACHE_CONTROL);
  responseHeaders.set("content-type", "application/json; charset=utf-8");
  new Headers(headers).forEach((value: string, key: string) => {
    responseHeaders.set(key, value);
  });

  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders,
  });
}

export function createHealthResponse() {
  return createJsonResponse(buildHealthPayload(), 200, {
    "Cache-Control": PUBLIC_HEALTH_CACHE_CONTROL,
  });
}

export function createMcpInfoResponse() {
  return createJsonResponse(
    {
      ok: true,
      name: APP_NAME,
      version: APP_VERSION,
      endpoint: MCP_PATH,
      transport: "streamable-http",
    },
    200,
    {
      "Cache-Control": PUBLIC_HEALTH_CACHE_CONTROL,
      Vary: MCP_VARY_HEADER_VALUE,
      ...MCP_CORS_HEADERS,
    },
  );
}

export function createNotFoundResponse() {
  return createTextResponse("Not Found", 404);
}

export function createMcpPreflightResponse() {
  return new Response(null, {
    status: 204,
    headers: {
      ...DEFAULT_RESPONSE_HEADERS,
      "Cache-Control": PUBLIC_PREFLIGHT_CACHE_CONTROL,
      Vary: MCP_VARY_HEADER_VALUE,
      ...MCP_CORS_HEADERS,
    },
  });
}

function withDefaultSecurityHeaders(response: Response) {
  const headers = new Headers(response.headers);

  for (const [headerName, headerValue] of Object.entries(
    DEFAULT_RESPONSE_HEADERS,
  )) {
    headers.set(headerName, headerValue);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function createStaticRouteResponse({
  method,
  pathname,
}: {
  method?: string;
  pathname?: string;
} = {}) {
  if (method === "OPTIONS" && isMcpRoutePath(pathname)) {
    return createMcpPreflightResponse();
  }

  if (method === "GET" && pathname === "/health") {
    return createHealthResponse();
  }

  return null;
}

export async function writeWebResponseToNode(
  res: ServerResponse,
  response: Response,
) {
  res.statusCode = response.status;

  for (const [headerName, headerValue] of response.headers.entries()) {
    res.setHeader(headerName, headerValue);
  }

  if (!response.body) {
    res.end();
    return;
  }

  const body = Buffer.from(await response.arrayBuffer());
  res.end(body);
}

export function writeHeadResponseToNode(
  res: ServerResponse,
  response: Response,
) {
  res.statusCode = response.status;

  for (const [headerName, headerValue] of response.headers.entries()) {
    res.setHeader(headerName, headerValue);
  }

  res.end();
}

export async function handleMcpNodeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  {
    env = process.env,
    requestUrl = createNodeRequestUrl(req, MCP_PATH),
  }: McpRequestOptions = {},
) {
  logHttpEvent("mcp_request_started", {
    env,
    runtime: "node",
    method: req.method ?? "UNKNOWN",
    pathname: requestUrl.pathname,
  });

  for (const [headerName, headerValue] of Object.entries(
    DEFAULT_RESPONSE_HEADERS,
  )) {
    res.setHeader(headerName, headerValue);
  }

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id");
  res.setHeader("Vary", MCP_VARY_HEADER_VALUE);

  const server = createQuestionerServer(
    buildServerRuntimeOptions({
      env,
      requestUrl,
    }),
  );
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  req.on("aborted", () => {
    void transport.close();
    void server.close();
  });

  res.on("close", () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res);
    logHttpEvent("mcp_request_completed", {
      env,
      runtime: "node",
      method: req.method ?? "UNKNOWN",
      pathname: requestUrl.pathname,
      statusCode: res.statusCode,
    });
  } catch (error) {
    logHttpEvent("mcp_request_failed", {
      env,
      runtime: "node",
      method: req.method ?? "UNKNOWN",
      pathname: requestUrl.pathname,
      error: sanitizeErrorForLog(error),
    });

    if (!res.headersSent) {
      await writeWebResponseToNode(
        res,
        createTextResponse("Internal server error", 500),
      );
    }
  }
}

export async function handleMcpWebRequest(
  request: Request,
  {
    env = process.env,
    requestUrl = new URL(request.url),
  }: WebMcpRequestOptions = {},
) {
  const acceptHeader = request.headers.get("accept") ?? "";

  if (
    request.method === "GET" &&
    !acceptHeader.toLowerCase().includes("text/event-stream")
  ) {
    return createMcpInfoResponse();
  }

  logHttpEvent("mcp_request_started", {
    env,
    runtime: "web",
    method: request.method,
    pathname: requestUrl.pathname,
  });

  const server = createQuestionerServer(
    buildServerRuntimeOptions({
      env,
      requestUrl,
    }),
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  const closeTransport = () => {
    void transport.close();
    void server.close();
  };

  request.signal?.addEventListener("abort", closeTransport, { once: true });

  try {
    await server.connect(transport);
    const response = withDefaultSecurityHeaders(
      await transport.handleRequest(request),
    );
    response.headers.set("Vary", MCP_VARY_HEADER_VALUE);
    const contentType = response.headers.get("content-type") ?? "";

    if (!contentType.includes("text/event-stream")) {
      closeTransport();
    }

    logHttpEvent("mcp_request_completed", {
      env,
      runtime: "web",
      method: request.method,
      pathname: requestUrl.pathname,
      statusCode: response.status,
    });

    return response;
  } catch (error) {
    logHttpEvent("mcp_request_failed", {
      env,
      runtime: "web",
      method: request.method,
      pathname: requestUrl.pathname,
      error: sanitizeErrorForLog(error),
    });
    closeTransport();
    return createTextResponse("Internal server error", 500);
  }
}

export async function routeNodeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  { env = process.env }: NodeRouteOptions = {},
) {
  const requestUrl = createNodeRequestUrl(req, "/");
  logHttpEvent("http_request", {
    env,
    runtime: "node",
    method: req.method ?? "GET",
    pathname: requestUrl.pathname,
  });
  const staticRouteResponse = createStaticRouteResponse({
    method: req.method ?? "GET",
    pathname: requestUrl.pathname,
  });

  if (staticRouteResponse) {
    await writeWebResponseToNode(res, staticRouteResponse);
    return;
  }

  if ((req.method ?? "GET") === "GET" || req.method === "HEAD") {
    const publicAssetResponse = createPublicAssetResponse(requestUrl.pathname);

    if (publicAssetResponse) {
      if (req.method === "HEAD") {
        writeHeadResponseToNode(res, publicAssetResponse);
        return;
      }

      await writeWebResponseToNode(res, publicAssetResponse);
      return;
    }
  }

  if (
    req.method &&
    isMcpRoutePath(requestUrl.pathname) &&
    MCP_ALLOWED_METHODS.has(req.method)
  ) {
    await handleMcpNodeRequest(req, res, { env, requestUrl });
    return;
  }

  await writeWebResponseToNode(res, createNotFoundResponse());
}
