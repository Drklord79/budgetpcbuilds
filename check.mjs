#!/usr/bin/env node
// Post-launch checks for the built site: word counts, required tags, internal links.
// Run after `npm run build`. Exit code 1 means something needs a fix.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "./site.config.mjs";

const SITE_HOST = new URL(site.url).host;
const BASE = new URL(site.url).pathname.replace(/\/$/, "");
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const SRC = path.join(ROOT, "src");

const problems = [];

if (!fs.existsSync(DIST)) {
  console.error("dist/ is missing. Run `npm run build` first.");
  process.exit(1);
}

const htmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html")) htmlFiles.push(full);
  }
}
walk(DIST);

const textOf = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

// Posts: 900 to 1400 words of readable text.
for (const file of htmlFiles.filter((f) => f.includes(`${path.sep}posts${path.sep}`))) {
  const html = fs.readFileSync(file, "utf8");
  const article = (html.match(/<div class="post__body">([\s\S]*?)<\/div>\s*<aside/) || [])[1] || "";
  const words = textOf(article).split(" ").filter(Boolean).length;
  const slug = path.basename(path.dirname(file));
  if (words < 900 || words > 1400) {
    problems.push(`${slug}: ${words} words (needs 900-1400)`);
  } else {
    console.log(`ok   ${slug}: ${words} words`);
  }

  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) problems.push(`${slug}: ${h1s} h1 tags (needs 1)`);
  if (!/<figure class="photo-placeholder"/.test(html)) problems.push(`${slug}: no photo placeholder`);
  if (!/AD SLOT 1 of 2/.test(html)) problems.push(`${slug}: no ad slot above the body`);
  if (!/AD SLOT 2 of 2/.test(html)) problems.push(`${slug}: no sidebar ad slot`);
  if (!/<meta property="og:title"/.test(html)) problems.push(`${slug}: no og:title`);
  if (!/<link rel="canonical"/.test(html)) problems.push(`${slug}: no canonical link`);
}

// Every page: title, description, one h1, Open Graph.
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const rel = path.relative(DIST, file);
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) problems.push(`${rel}: ${h1s} h1 tags (needs 1)`);
  if (!/<title>[^<]{10,}<\/title>/.test(html)) problems.push(`${rel}: missing or short <title>`);
  if (!/<meta name="description" content="[^"]{40,}"/.test(html))
    problems.push(`${rel}: missing or short meta description`);
  if (!/<meta property="og:description"/.test(html)) problems.push(`${rel}: no og:description`);
  if (!/lang="en"/.test(html)) problems.push(`${rel}: no lang attribute`);

  // Internal links must point at real files.
  for (const match of html.matchAll(/href="(\/[^"#?]*)/g)) {
    let href = match[1];
    // Links carry the GitHub Pages base path; the files live at the dist root.
    if (BASE && (href === BASE || href.startsWith(`${BASE}/`))) {
      href = href.slice(BASE.length) || "/";
    }
    if (href.startsWith("//") || href === "/") continue;
    const target = href.endsWith("/") ? path.join(DIST, href, "index.html") : path.join(DIST, href);
    if (!fs.existsSync(target) && !fs.existsSync(`${target}.html`)) {
      problems.push(`${rel}: broken internal link ${href}`);
    }
  }
}

// Posts must be listed on the home page.
const home = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
for (const file of fs.readdirSync(path.join(SRC, "posts"))) {
  const slug = file.replace(/\.html$/, "");
  if (!home.includes(`/posts/${slug}/`)) problems.push(`home page does not link to ${slug}`);
}

// Sitemap must include every page.
const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
for (const file of htmlFiles) {
  const rel = path.relative(DIST, file).split(path.sep).join("/");
  const url = `/${rel.replace(/index\.html$/, "")}`;
  if (!sitemap.includes(`<loc>`) || !sitemap.includes(url.replace(/\/$/, "/"))) {
    problems.push(`sitemap is missing ${url}`);
  }
}
for (const required of ["robots.txt", "sitemap.xml", "assets/styles.css"]) {
  if (!fs.existsSync(path.join(DIST, required))) problems.push(`dist/${required} is missing`);
}

// No third-party requests.
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  for (const hit of html.matchAll(/(?:src|href)="(https?:)?\/\/([^"/]+)[^"]*"/g)) {
    const host = hit[2];
    if (host === SITE_HOST || host === `www.${SITE_HOST}`) continue;
    problems.push(`${path.relative(DIST, file)}: external request to ${host}`);
  }
  if (/<script/i.test(html.replace(/<!--[\s\S]*?-->/g, "")))
    problems.push(`${path.relative(DIST, file)}: contains a <script> tag`);
}

if (problems.length) {
  console.error("\nProblems:");
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log(`\nAll checks passed (${htmlFiles.length} pages).`);
