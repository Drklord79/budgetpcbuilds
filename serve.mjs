#!/usr/bin/env node
// Tiny static file server for dist/. No dependencies. Handles clean URLs.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "./site.config.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
// Same rule as the build: a project site lives under the path of site.url.
const BASE = new URL(site.url).pathname.replace(/\/$/, "");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function resolveFile(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(urlPath, "http://localhost").pathname);
  } catch {
    return null;
  }

  // Accept both / and /budgetpcbuilds/ locally so links match production.
  if (BASE) {
    if (pathname === BASE) pathname = "/";
    else if (pathname.startsWith(`${BASE}/`)) pathname = pathname.slice(BASE.length);
  }

  const candidates = [];
  if (pathname.endsWith("/")) candidates.push(path.join(DIST, pathname, "index.html"));
  else candidates.push(path.join(DIST, pathname));
  candidates.push(path.join(DIST, `${pathname}.html`));
  candidates.push(path.join(DIST, pathname, "index.html"));

  for (const candidate of candidates) {
    const normalized = path.normalize(candidate);
    if (!normalized.startsWith(DIST)) continue;
    if (fs.existsSync(normalized) && fs.statSync(normalized).isFile()) return normalized;
  }
  return null;
}

export function startServer(port = Number(process.env.PORT) || 3000, host = "0.0.0.0") {
  const server = http.createServer((req, res) => {
    const requestPath = (req.url || "/").split("?")[0];
    if (BASE && requestPath === "/") {
      res.writeHead(302, { location: `${BASE}/` });
      res.end();
      return;
    }

    const file = resolveFile(req.url || "/");

    if (!file) {
      const notFound = path.join(DIST, "404.html");
      if (fs.existsSync(notFound)) {
        res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
        res.end(fs.readFileSync(notFound));
      } else {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("404 Not Found");
      }
      return;
    }

    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, { "content-type": type, "cache-control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });

  server.listen(port, host, () => {
    console.log(`Serving dist/ at http://localhost:${port}`);
  });
  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) startServer();
