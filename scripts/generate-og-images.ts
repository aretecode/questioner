import { mkdir, rm } from "node:fs/promises";
import { extname, join, normalize, relative } from "node:path";

const repoRoot = process.cwd();
const publicDir = join(repoRoot, "public");
const outputDir = join(publicDir, "og");
const tempDir = join(repoRoot, ".cache", "og-images");

const chromePath =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const magickPath = process.env.MAGICK_PATH ?? "/opt/homebrew/bin/magick";

const pages = [
  { path: "/", output: "questioner-home-og.png" },
  { path: "/privacy-policy", output: "questioner-privacy-policy-og.png" },
  { path: "/terms-of-use", output: "questioner-terms-of-use-og.png" },
  { path: "/open-source", output: "questioner-open-source-og.png" },
  {
    path: "/datacatalog/first-free-chatgpt-app",
    output: "questioner-datacatalog-first-free-chatgpt-app-og.png",
  },
] as const;

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
]);

function publicPathFor(pathname: string) {
  if (pathname === "/") return join(publicDir, "index.html");
  if (
    ["/privacy-policy", "/terms-of-use", "/open-source"].includes(pathname)
  ) {
    return join(publicDir, pathname.slice(1), "index.html");
  }

  if (pathname === "/datacatalog/first-free-chatgpt-app") {
    return join(
      publicDir,
      "datacatalog",
      "first-free-chatgpt-app",
      "index.html",
    );
  }

  const normalizedPath = normalize(decodeURIComponent(pathname)).replace(/^\/+/, "");
  const filePath = join(publicDir, normalizedPath);
  const relativePath = relative(publicDir, filePath);

  if (relativePath.startsWith("..") || relativePath.includes("..")) return null;
  return filePath;
}

async function run(command: string, args: string[]) {
  const process = Bun.spawn([command, ...args], {
    stdout: "pipe",
    stderr: "pipe",
  });
  const [exitCode, stdout, stderr] = await Promise.all([
    process.exited,
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ]);

  if (exitCode !== 0) {
    throw new Error(`${command} failed with exit code ${exitCode}\n${stdout}\n${stderr}`);
  }
}

await mkdir(outputDir, { recursive: true });
await rm(tempDir, { force: true, recursive: true });
await mkdir(tempDir, { recursive: true });

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);
    let filePath = publicPathFor(url.pathname);

    if (!filePath) return new Response("Not found", { status: 404 });

    let file = Bun.file(filePath);
    if (!(await file.exists())) {
      const indexFilePath = join(filePath, "index.html");
      const indexFile = Bun.file(indexFilePath);
      if (!(await indexFile.exists())) {
        return new Response("Not found", { status: 404 });
      }
      filePath = indexFilePath;
      file = indexFile;
    }

    return new Response(file, {
      headers: {
        "cache-control": "no-store",
        "content-type": contentTypes.get(extname(filePath)) ?? "application/octet-stream",
      },
    });
  },
});

try {
  const origin = `http://127.0.0.1:${server.port}`;

  for (const page of pages) {
    const rawPath = join(tempDir, page.output);
    const outputPath = join(outputDir, page.output);

    await run(chromePath, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      "--virtual-time-budget=1500",
      `--screenshot=${rawPath}`,
      `${origin}${page.path}`,
    ]);

    await run(magickPath, [
      rawPath,
      "-resize",
      "1200x630^",
      "-gravity",
      "north",
      "-extent",
      "1200x630",
      "-strip",
      "-define",
      "png:compression-level=9",
      "-define",
      "png:compression-filter=5",
      outputPath,
    ]);

    console.log(`wrote ${relative(repoRoot, outputPath)}`);
  }
} finally {
  server.stop(true);
}
