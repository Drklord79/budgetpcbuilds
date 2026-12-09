#!/usr/bin/env node
// Static site build. No dependencies, no framework, no client-side bundle.
// Source lives in src/, output goes to dist/ as plain files.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { site } from "./site.config.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const STATIC = path.join(ROOT, "static");

const BASE_TPL = fs.readFileSync(path.join(SRC, "layouts", "base.html"), "utf8");

// GitHub Pages serves a project site from a subpath, for example
// /budgetpcbuilds/. Take that path from site.url so a custom domain that sits
// at the root needs no other change.
const BASE = new URL(site.url).pathname.replace(/\/$/, "");

const esc = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Front matter is a simple block between two "---" lines, "key: value" per line.
function parseDoc(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: text.trim() };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const split = line.indexOf(":");
    if (split === -1) continue;
    data[line.slice(0, split).trim()] = line.slice(split + 1).trim();
  }
  return { data, body: match[2].trim() };
}

function readDoc(file) {
  return parseDoc(fs.readFileSync(file, "utf8"));
}

function formatDate(iso) {
  const date = new Date(`${iso}T12:00:00Z`);
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function wordCount(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function readingTime(html) {
  return Math.max(1, Math.round(wordCount(html) / 230));
}

function page(options) {
  const {
    title,
    description,
    canonical,
    ogType = "website",
    bodyClass = "",
    current = "",
    content,
  } = options;

  // CONTENT is replaced first so that page-level tokens inside a page body
  // (for example {{EMAIL}} on the contact page) are filled in too.
  const map = {
    "{{CONTENT}}": content,
    "{{TITLE}}": esc(title),
    "{{DESCRIPTION}}": esc(description),
    "{{CANONICAL}}": esc(canonical),
    "{{OG_TYPE}}": esc(ogType),
    "{{BODY_CLASS}}": esc(bodyClass),
    "{{SITE_NAME}}": esc(site.name),
    "{{SITE_TAGLINE}}": esc(site.tagline),
    "{{EMAIL}}": esc(site.email),
    "{{YEAR}}": String(new Date().getFullYear()),
    "{{HOME_CURRENT}}": current === "home" ? ' aria-current="page"' : "",
    "{{ABOUT_CURRENT}}": current === "about" ? ' aria-current="page"' : "",
    "{{CONTACT_CURRENT}}": current === "contact" ? ' aria-current="page"' : "",
  };

  let html = BASE_TPL;
  for (const [token, value] of Object.entries(map)) html = html.replaceAll(token, value);

  // Turn root-absolute links ("" and "/posts/...") into links under the base
  // path. Pages and posts are written with root-absolute links on purpose, so
  // the same source works on a subpath and on a bare domain.
  if (BASE) html = html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`);

  return html;
}

function loadPosts() {
  const dir = path.join(SRC, "posts");
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".html"))
    .map((file) => {
      const { data, body } = readDoc(path.join(dir, file));
      const slug = file.replace(/\.html$/, "");
      return {
        slug,
        title: data.title || slug,
        summary: data.summary || "",
        date: data.date || "2026-01-01",
        category: data.category || "Guide",
        body,
        url: `/posts/${slug}/`,
        minutes: readingTime(body),
        words: wordCount(body),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function postCard(post) {
  return `        <article class="card">
          <p class="card__kicker">${esc(post.category)}</p>
          <h2 class="card__title"><a href="${post.url}">${esc(post.title)}</a></h2>
          <p class="card__summary">${esc(post.summary)}</p>
          <p class="card__meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span aria-hidden="true">·</span>${post.minutes} min read</p>
        </article>`;
}

function relatedList(posts, currentSlug) {
  const others = posts.filter((post) => post.slug !== currentSlug).slice(0, 3);
  return others
    .map(
      (post) => `          <li><a href="${post.url}">${esc(post.title)}</a><span class="sidebar__meta">${formatDate(post.date)}</span></li>`
    )
    .join("\n");
}

function renderPost(post, posts) {
  const canonical = site.url + post.url;

  const content = `      <article class="post">
        <header class="post__header wrap">
          <p class="eyebrow">${esc(post.category)}</p>
          <h1>${esc(post.title)}</h1>
          <p class="post__summary">${esc(post.summary)}</p>
          <p class="post__meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span aria-hidden="true">·</span>${post.minutes} min read</p>
          <p class="post__note">Prices are rough US used-market ranges, not live quotes.</p>
        </header>

        <!-- ============================================================
             AD SLOT 1 of 2 — display ad ABOVE THE POST BODY.
             Paste your ad network's <script> and <ins> tags inside the
             .ad-slot div below when you are ready. Keep the label and the
             reserved height so the page does not jump. No ad code is
             loaded today on purpose.
             ============================================================ -->
        <div class="wrap">
          <div class="ad-slot ad-slot--leaderboard" aria-label="Advertisement"></div>
        </div>

        <div class="wrap post__layout">
          <div class="post__body">
${post.body}
          </div>

          <aside class="sidebar" aria-label="Sidebar">
            <!-- ========================================================
                 AD SLOT 2 of 2 — display ad IN THE SIDEBAR.
                 On phones the sidebar moves below the article, so this
                 slot stays out of the reader's way. Paste ad code inside
                 the .ad-slot div below. Nothing is loaded today.
                 ======================================================== -->
            <div class="ad-slot ad-slot--sidebar" aria-label="Advertisement"></div>

            <section class="sidebar__box">
              <h2 class="sidebar__title">Keep reading</h2>
              <ul class="sidebar__list">
${relatedList(posts, post.slug)}
              </ul>
            </section>

            <section class="sidebar__box sidebar__box--quiet">
              <h2 class="sidebar__title">About prices</h2>
              <p class="sidebar__note">Every price on this site is a rough range for used parts in the United States. Prices move. Check current listings before you buy.</p>
            </section>
          </aside>
        </div>

        <div class="wrap">
          <nav class="post__back" aria-label="Back to posts">
            <a class="button button--ghost" href="/#posts">All guides</a>
          </nav>
        </div>
      </article>`;

  const title = `${post.title} | ${site.name}`;
  return page({
    title,
    description: post.summary,
    canonical,
    ogType: "article",
    bodyClass: "page-post",
    content,
  });
}

function renderPage(file, posts, options = {}) {
  const { data, body } = readDoc(file);
  const slug = path.basename(path.dirname(file));
  const url = slug === "pages" ? "/" : `/${slug}/`;
  const canonical = site.url + (options.url || url);

  let content = body;
  if (content.includes("{{LATEST_POSTS}}")) {
    content = content.replace("{{LATEST_POSTS}}", posts.map(postCard).join("\n"));
  }

  const title =
    options.title ||
    (data.title ? `${data.title} | ${site.name}` : `${site.name} — ${site.tagline}`);

  return page({
    title,
    description: data.description || site.description,
    canonical,
    bodyClass: options.bodyClass || "page",
    current: options.current || "",
    content,
  });
}

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else fs.copyFileSync(source, target);
  }
}

export function build() {
  const started = Date.now();
  const posts = loadPosts();

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  copyDir(STATIC, DIST);
  copyDir(path.join(SRC, "assets"), path.join(DIST, "assets"));

  // Posts: /posts/<slug>/index.html
  for (const post of posts) {
    write(path.join(DIST, "posts", post.slug, "index.html"), renderPost(post, posts));
  }

  // Home
  write(
    path.join(DIST, "index.html"),
    renderPage(path.join(SRC, "pages", "index.html"), posts, {
      current: "home",
      url: "/",
      title: `${site.name} — ${site.tagline}`,
      bodyClass: "page-home",
    })
  );

  // About / contact / privacy
  for (const name of ["about", "contact", "privacy"]) {
    write(
      path.join(DIST, name, "index.html"),
      renderPage(path.join(SRC, "pages", `${name}.html`), posts, {
        current: name,
        bodyClass: `page-${name}`,
      })
    );
  }

  // Sitemap
  const urls = [
    { loc: "/", priority: "1.0" },
    { loc: "/about/", priority: "0.5" },
    { loc: "/contact/", priority: "0.5" },
    { loc: "/privacy/", priority: "0.3" },
    ...posts.map((post) => ({
      loc: post.url,
      lastmod: post.date,
      priority: "0.8",
    })),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (entry) => `  <url>
    <loc>${site.url}${entry.loc}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""}
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  write(path.join(DIST, "sitemap.xml"), sitemap);

  // robots.txt (generated so the sitemap URL always matches site.config.mjs)
  write(
    path.join(DIST, "robots.txt"),
    `User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap.xml
`
  );

  const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
  const total = fs
    .readdirSync(DIST, { recursive: true })
    .map((entry) => path.join(DIST, entry))
    .filter((entry) => fs.statSync(entry).isFile())
    .reduce((sum, entry) => sum + fs.statSync(entry).size, 0);

  console.log(`Built ${posts.length} posts in ${Date.now() - started}ms`);
  for (const post of posts) {
    console.log(`  ${post.words} words  ${post.url}`);
  }
  console.log(`Output: dist/ (${kb(total)})`);
  return posts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) build();
