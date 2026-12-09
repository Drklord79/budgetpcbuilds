#!/usr/bin/env node
// Development loop: build, serve dist/, rebuild when a file in src/ changes.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";
import { startServer } from "./serve.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;

build();
startServer(port);

let timer;
const rebuild = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      build();
    } catch (error) {
      console.error("Build failed:", error.message);
    }
  }, 120);
};

for (const dir of [path.join(ROOT, "src"), path.join(ROOT, "static")]) {
  if (!fs.existsSync(dir)) continue;
  fs.watch(dir, { recursive: true }, rebuild);
}

console.log("Watching src/ and static/ for changes. Press Ctrl+C to stop.");
