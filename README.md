# Budget PC Builds

A static content site about building cheap PCs and upgrading old computers, for readers in the United States on a small budget.

Hand-written HTML, CSS and a small Node build script. No framework, no database, no server code, no client-side JavaScript, no external requests. It builds to plain files in `dist/` and deploys free on Cloudflare Pages, Netlify or GitHub Pages.

## What is in the box

- Five finished guides (900–1400 words each) in `src/posts/`
- Home, about, contact and privacy pages in `src/pages/`
- One shared layout in `src/layouts/base.html`
- One stylesheet in `src/assets/styles.css` (light and dark mode, one accent color)
- Generated `sitemap.xml` and `robots.txt`
- Two commented ad slots: above the post body and in the sidebar
- A check script that verifies word counts, SEO tags, internal links and external requests

## Requirements

Node.js 20 or newer. There are no npm dependencies, so there is nothing to install.

## Run it locally

```bash
npm run dev
```

This builds the site, serves it at <http://localhost:3000>, and rebuilds when a file in `src/` or `static/` changes. To use another port: `PORT=4000 npm run dev`.

To serve a build without watching:

```bash
npm run build && npm start
```

## Build it

```bash
npm run build
```

Output goes to `dist/`. The command prints the word count of each post.

To check the build (word counts, one `h1` per page, titles, meta descriptions, Open Graph tags, internal links, sitemap coverage, no external requests):

```bash
npm run check
```

## Deploy free on GitHub Pages

This repository publishes itself. `.github/workflows/publish.yml` builds `dist/` on every push to `main`, runs the checks, and pushes the result to the `gh-pages` branch. GitHub Pages serves that branch.

Live site: <https://drklord79.github.io/budgetpcbuilds/> (repository: <https://github.com/Drklord79/budgetpcbuilds>)

Repository setting, already applied: **Settings → Pages → Source: Deploy from a branch → Branch: `gh-pages` → `/ (root)`**.

The site is served from the `/budgetpcbuilds/` subpath. The build reads that path from `url` in `site.config.mjs` and prefixes every internal link, so no other setting is needed. When a custom domain is connected, change `url` to that domain and the prefix becomes empty by itself.

To publish a change: commit and push to `main`, then wait about a minute for the workflow to finish.

## Deploy free on Cloudflare Pages

1. Push this folder to a GitHub or GitLab repository.
2. In the Cloudflare dashboard, open **Workers & Pages → Create → Pages → Connect to Git**, and pick the repository.
3. Use these build settings:
   - Framework preset: **None**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: leave empty
4. Click **Save and Deploy**. The site goes live at `<project>.pages.dev`.
5. Add your own domain under **Custom domains** when you have one.

No environment variables are needed. There is no Node version file, so set `NODE_VERSION=20` under **Settings → Environment variables** if the build machine uses an older Node.

## Deploy free on Netlify

1. Push this folder to a GitHub or GitLab repository.
2. In Netlify, choose **Add new site → Import an existing project**, and pick the repository.
3. Use these build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Click **Deploy site**. The site goes live at `<project>.netlify.app`.

The included `netlify.toml` already sets those values, so Netlify should fill them in for you.

Drag-and-drop also works: run `npm run build`, then drag the `dist` folder onto the Netlify **Deploys** page. Cloudflare Pages has the same option under **Create → Pages → Upload assets**.

## Add a new post

Create one file in **`src/posts/`**. The file name becomes the URL, so `used-ssd-guide.html` becomes `/posts/used-ssd-guide/`.

```html
---
title: Your post title
summary: One sentence that also becomes the meta description and the card text.
date: 2026-12-15
category: Buying used
---
<p>Opening paragraph.</p>

<h2>A section heading</h2>
<p>Body copy in plain HTML: p, h2, h3, ul, ol, table, figure, a.</p>
```

Rules for the post file:

- `title`, `summary`, `date` (YYYY-MM-DD) and `category` go between the two `---` lines.
- Start with body copy, not an `<h1>`. The layout adds the `h1` from `title`.
- Add a photo placeholder figure with the note that says what photo is needed. Copy the block from an existing post.
- Link to a real image with an `alt` attribute when the photo exists.
- Run `npm run build && npm run check` to confirm the word count is between 900 and 1400.

The home page, the related-posts sidebar and `sitemap.xml` update automatically. Posts are sorted newest first by `date`.

## Edit the site settings

Open `site.config.mjs`:

- `name` and `tagline`: shown in the header, footer and titles.
- `url`: the live address, with no trailing slash. It is the only setting to change when a custom domain is bought. The path part of this URL becomes the link prefix, and the URL is used for canonical tags, Open Graph links and the sitemap. Current value: `https://drklord79.github.io/budgetpcbuilds`.
- `email`: the address on the contact page. Currently set to `Hyper.tech1.inc@gmail.com`. Change it here if the inbox changes.

## Turn on ads later

Two slots are reserved and commented in each post:

- `AD SLOT 1 of 2`: above the post body, leaderboard size (`.ad-slot--leaderboard`).
- `AD SLOT 2 of 2`: in the sidebar (`.ad-slot--sidebar`).

Paste the ad network's script and `<ins>` tag inside the matching `.ad-slot` div. Empty slots are hidden by CSS, and they appear with a reserved height as soon as they hold ad code, so the page does not jump. No ad or analytics code is loaded today, and the privacy policy says so.

## Design notes

- One accent color: burnt orange (`#c2410c` in light mode, `#fb923c` in dark mode).
- Dark mode follows `prefers-color-scheme`. There is no toggle and no stored preference, so no cookies or local storage.
- System font stack only. No Google Fonts, no font files.
- Body text is `1.125rem` with a `68ch` measure.
- The logo is CSS only: a rounded square with an inner outline, plus text.

## File map

```
build.mjs              Build script: reads src/, writes dist/, generates sitemap and robots.txt
check.mjs              Post-build verification
serve.mjs              Local static server with clean URL support
dev.mjs                Build + serve + watch
site.config.mjs        Site name, URL, email
src/layouts/base.html  Shared page shell (head, header, footer)
src/pages/             index.html, about.html, contact.html, privacy.html
src/posts/             One HTML file per article
src/assets/styles.css  The only stylesheet
static/                Files copied to dist/ as-is (empty for now, add images here)
```

Put photos in `src/assets/img/` (they are copied to `/assets/img/`) or in `static/` for anything you want served from the root.

## Before launch

1. Buy a domain, connect it in **Settings → Pages → Custom domain**, then change `url` in `site.config.mjs` to that domain (the only place the domain appears).
2. Add real photographs to the five photo placeholders in the posts.
3. Run `npm run build && npm run check` before you push.
