import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(currentDir);
const publicDir = join(repoRoot, "public");
const firstFreeChatgptAppCatalogDir = join(
  publicDir,
  "datacatalog",
  "first-free-chatgpt-app",
);
const firstFreeChatgptAppArtifactDir = join(
  firstFreeChatgptAppCatalogDir,
  "artifacts",
);

const PUBLIC_ROUTES = new Map([
  [
    "/",
    {
      filePath: join(publicDir, "index.html"),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/privacy-policy",
    {
      filePath: join(publicDir, "privacy-policy", "index.html"),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/terms-of-use",
    {
      filePath: join(publicDir, "terms-of-use", "index.html"),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/open-source",
    {
      filePath: join(publicDir, "open-source", "index.html"),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app",
    {
      filePath: join(firstFreeChatgptAppCatalogDir, "index.html"),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-chatgpt-apps-directory.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-chatgpt-apps-directory.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-chatgpt-apps-lifestyle.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-chatgpt-apps-lifestyle.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-chatgpt-apps-productivity.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-chatgpt-apps-productivity.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-marketplace-snapshot.normalized-summary.json",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-marketplace-snapshot.normalized-summary.json",
      ),
      contentType: "application/json; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-directory.embedded-react-router-stream.json",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-directory.embedded-react-router-stream.json",
      ),
      contentType: "application/json; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-directory.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-directory.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-lifestyle.archive-status.json",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-lifestyle.archive-status.json",
      ),
      contentType: "application/json; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-lifestyle.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-lifestyle.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-productivity.embedded-react-router-stream.json",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-productivity.embedded-react-router-stream.json",
      ),
      contentType: "application/json; charset=utf-8",
    },
  ],
  [
    "/datacatalog/first-free-chatgpt-app/artifacts/2026-04-23-wayback-chatgpt-apps-productivity.raw.html",
    {
      filePath: join(
        firstFreeChatgptAppArtifactDir,
        "2026-04-23-wayback-chatgpt-apps-productivity.raw.html",
      ),
      contentType: "text/html; charset=utf-8",
    },
  ],
  [
    "/site.css",
    {
      filePath: join(publicDir, "site.css"),
      contentType: "text/css; charset=utf-8",
    },
  ],
  [
    "/questioner-logo.svg",
    {
      filePath: join(publicDir, "questioner-logo.svg"),
      contentType: "image/svg+xml",
    },
  ],
  [
    "/questioner-logo-156.png",
    {
      filePath: join(publicDir, "questioner-logo-156.png"),
      contentType: "image/png",
    },
  ],
  [
    "/landing-preview-initial.png",
    {
      filePath: join(publicDir, "landing-preview-initial.png"),
      contentType: "image/png",
    },
  ],
  [
    "/landing-preview-custom-answer.png",
    {
      filePath: join(publicDir, "landing-preview-custom-answer.png"),
      contentType: "image/png",
    },
  ],
  [
    "/landing-preview-next-step.png",
    {
      filePath: join(publicDir, "landing-preview-next-step.png"),
      contentType: "image/png",
    },
  ],
  [
    "/og/questioner-home-og.png",
    {
      filePath: join(publicDir, "og", "questioner-home-og.png"),
      contentType: "image/png",
    },
  ],
  [
    "/og/questioner-privacy-policy-og.png",
    {
      filePath: join(publicDir, "og", "questioner-privacy-policy-og.png"),
      contentType: "image/png",
    },
  ],
  [
    "/og/questioner-terms-of-use-og.png",
    {
      filePath: join(publicDir, "og", "questioner-terms-of-use-og.png"),
      contentType: "image/png",
    },
  ],
  [
    "/og/questioner-open-source-og.png",
    {
      filePath: join(publicDir, "og", "questioner-open-source-og.png"),
      contentType: "image/png",
    },
  ],
  [
    "/robots.txt",
    {
      filePath: join(publicDir, "robots.txt"),
      contentType: "text/plain; charset=utf-8",
    },
  ],
  [
    "/sitemap.xml",
    {
      filePath: join(publicDir, "sitemap.xml"),
      contentType: "application/xml; charset=utf-8",
    },
  ],
]);

const HTML_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy":
    "default-src 'none'; base-uri 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; frame-ancestors 'none'; form-action 'none';",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

const ASSET_HEADERS = {
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

const fileCache = new Map<string, ReturnType<typeof Bun.file>>();

function getPublicFile(filePath: string) {
  const cachedFile = fileCache.get(filePath);
  if (cachedFile) {
    return cachedFile;
  }

  const file = Bun.file(filePath);
  fileCache.set(filePath, file);
  return file;
}

export function createPublicAssetResponse(pathname) {
  const asset = PUBLIC_ROUTES.get(pathname);

  if (!asset) {
    return null;
  }

  const body = getPublicFile(asset.filePath);
  const isHtml = asset.contentType.startsWith("text/html");

  return new Response(body, {
    status: 200,
    headers: {
      ...(isHtml ? HTML_HEADERS : ASSET_HEADERS),
      "content-type": asset.contentType,
    },
  });
}
