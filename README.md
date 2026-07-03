# Bash Cheat Code

A fast, navigable guide to learning the Bash shell — a restructured, searchable version of Dave Eddy's
[*Complete Bash Scripting Course*](https://www.youtube.com/watch?v=Sx9zG7wa4FA) (~7 hours), built with
[Docusaurus](https://docusaurus.io/).

It's organized as **10 parts** (a learning path) plus a **Reference** section with a one-page cheat sheet
and a "Safe Bash" best-practices guide.

## Run it locally

```bash
npm install      # first time only
npm run start    # dev server with live reload at http://localhost:3000
```

The site lives at `/learn` (e.g. http://localhost:3000/learn/intro).

### Don't auto-open a browser

By default the dev server tries to open your browser, which on macOS can print a
harmless `Not authorized to send Apple events` error. To start it without opening a browser:

```bash
BROWSER=none npm run start
# or the equivalent shortcut:
npm run start:no-browser
```

## Build the static site

```bash
npm run build    # outputs to ./build
npm run serve    # preview the production build
```

## Deploy to GitHub Pages

Live site: **https://NicPy.github.io/bash-tutorial/**

GitHub Pages must serve the **`gh-pages`** branch (folder `/`), **not** `main`. Serving
`main` only renders `README.md` — the Docusaurus build output is pushed separately.

**One-time setup:** Settings → Pages → Deploy from a branch → `gh-pages` / `(root)`.

**Publish updates:**

```bash
USE_SSH=true npm run deploy
```

(`GIT_USER=NicPy npm run deploy` if you use HTTPS remotes.)

## Where things live

| Path | What |
| --- | --- |
| `docs/` | All lesson content, grouped into numbered part folders |
| `docs/reference/` | Cheat sheet + best practices |
| `docs/**/_category_.json` | Sidebar section labels and order |
| `docusaurus.config.js` | Site config (title, navbar, footer, theme) |
| `sidebars.js` | Sidebar (auto-generated from the `docs/` folder tree) |
| `src/pages/index.js` | Homepage |

To add a lesson, drop a Markdown file into the relevant `docs/NN-*/` folder with frontmatter
(`sidebar_position`, `title`, `description`). The sidebar updates itself.

## Credit

All underlying material is from **Dave Eddy's** *Complete Bash Scripting Course*
([YouTube](https://www.youtube.com/watch?v=Sx9zG7wa4FA) · [course.ysap.sh](https://course.ysap.sh/)).
This repository is an independent study guide / reorganization of that course.
