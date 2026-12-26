# AGENTS.md

Guidance for coding agents working on this repository. Read README.md for the architecture.

## Commands

Use Bun only. Do not use npm, pnpm or yarn, and do not add a second lockfile.

- `bun install --frozen-lockfile`: install
- `bun run dev`: dev server
- `bunx biome ci .`: lint and format check (`bun run fix` applies safe fixes)
- `bun run check`: complete Biome rule list, content lint, snippet typecheck and snippet lint (`check:rules`, `check:content`, `check:snippets`)
- `bun run check:links`: external links in `content/` resolve (network; weekly in CI)
- `bun run docs:inventory`: diff the official docs index against `docs/syllabus-inventory.tsv` (run on each Next.js release)
- `bun run typecheck`: `next typegen` + `tsc --noEmit` (TypeScript 7)
- `bun run build`: production build. Every route must stay prerendered (○, ● or ◐ in the route table, never ƒ)
- `bun run export`: static snapshot to `out/`, after a build
- `bun scripts/eval.ts`: agent evaluation; see README.md. It spends the maintainer's usage, so ask before running `run` or `all`

Before finishing a change, run lint, `bun run check`, typecheck and build. CI runs the same four.

## Git workflow

- Commit all work to `development`. Do not open a pull request per module.
- `main` accepts pull requests from `development` only; the `validate` check rejects any other source.
- Batch work: open one pull request when a phase or release is ready, because every merge to `main` triggers a Vercel build.
- After a merge, run `git fetch origin && git merge --ff-only origin/main` on `development`, then push. `main` requires an up-to-date source branch.

## Hard constraints

- Runtime dependencies stay at `next`, `react` and `react-dom`. No CSS framework, MDX, Markdown library or UI kit. Ask before adding any dependency, including dev dependencies.
- No client code of our own: no `'use client'`, no `error.tsx`, no client-side state. Pages are Server Components.
- No `proxy.ts`. Static routing logic, redirects, rewrites and headers belong in `next.config.ts`.
- Cache Components is on. Do not use `export const dynamic`, `revalidate`, `fetchCache`, `dynamicParams` or `runtime`; the build rejects them. Do not read `cookies()`, `headers()` or the request in pages or Route Handlers, because that makes them dynamic.
- Content is read synchronously, once, in `src/lib/content.ts`. Keep it synchronous so prerendering stays static.
- Plain CSS in `src/styles/global.css`. Keep light/dark mode (`prefers-color-scheme`), print styles, and two fonts only, loaded with `next/font/google` in `src/app/layout.tsx`: DM Mono for text, weights 400 and 500 (it has no bold), and Cascadia Code for code blocks and inline code. `next/og` cannot read WOFF2, so Open Graph images and the icon use the TTF files in `src/fonts/`.
- Biome enforces code style. When a new convention is agreed, find the Biome rule for it (nursery included) or write a small GritQL plugin in `biome/`, and check that a wrong sample fails.
- Keep the Biome configs explicit: no presets or domains, and one line per rule in `biome.jsonc`. After a Biome update, `bun run check:rules` lists the rules to add; decide each one.
- `biome.jsonc` covers the repository, `biome/snippets.jsonc` the snippets in `content/`: tabs, single quotes, no semicolons, `type` over `interface`, explicit return types, `@/` imports, and `function` declarations instead of arrows assigned to a name. Use an arrow only where it is needed: a callback, a variable that needs a function type, or a lexical `this`. Name files and folders in lower-kebab-case.

## Content rules (`content/<module>/<slug>.md`)

- Format: frontmatter (`title`, `description`, `order`, `updated` as `YYYY-MM-DD`), a lead, then `## Rules`, `## Do / Don't` or `## Decision`, `## Snippet`, `## Gotchas` and `## Sources`.
- `content/<module>/` folders match `modules` in `src/lib/site.ts`, in learning-path order. When a page moves, add its old path to `src/lib/legacy-urls.ts`.
- List every page in at least one task in `src/lib/tasks.ts`, with at most four pages per task. Word a task as what the reader wants to do.
- Budget: the whole file is at most about 2,300 characters, so the served Markdown stays under 600 tokens. `bun run check:content` enforces it, along with the format, the Markdown subset, sources and the snippet constraints. Pages in its `overBudget` list are exempt for now; do not add one without asking.
- Target Next.js 16.5 App Router with Cache Components. Verify every claim against the current nextjs.org docs. Write in your own words, never copy sentences, and cite the official pages you used.
- Snippets must type-check and lint: `bun run check:snippets` compiles every `ts`/`tsx` fence and runs Biome on it. Import placeholders from `@/lib/...` instead of using undeclared helpers.
- Follow the Constraints in README.md. Snippets are TypeScript and import only from `next`, `react`, Web Platform APIs, `valibot`, `date-fns` and, in testing pages, `@playwright/test` and `bun:test`. No other package, no Pages Router, no webpack or Babel config, no experimental API.
- Use only the renderer's Markdown subset: `##`/`###` headings, paragraphs, flat `-`/`1.` lists, tables, fenced code with a language, inline code, `**bold**` and links. No HTML, images, nested lists or blockquotes.
- Biome skips `content/` on purpose, because it would reformat the code inside snippets. Keep tables compact (`| a | b |`) to save tokens.
- When a page changes, set its `updated` to today. It feeds the sitemap, JSON-LD, Open Graph, `index.json` and the Markdown header. Also update `site.contentUpdated` in `src/lib/site.ts`.

### Guides (`content/guides/<slug>.md`)

- A guide builds one feature. Format: frontmatter, a lead, then `## Applies` (links to reference pages), `## Steps` (one `###` per step), `## Check` (observable results), `## Before production` (what the guide leaves out) and `## Sources`.
- Budget: 7,000 characters, about 1,750 tokens. Split a guide that does not fit.
- A guide that extends another sets `builds-on: <slug>` in its frontmatter and links that guide in its lead. `check:snippets` compiles it on top of the other guide's files, which it may replace.
- The code is complete. Every `ts`/`tsx` fence starts with its path (`// src/app/...`), and `check:snippets` compiles each guide as one project, so a missing file or export fails.
- Keep storage in memory behind a small `src/lib/` module and say so, so that the guide runs as is and works with any database.
- Before publishing, build the guide in a scratch app and confirm each `## Check` line in a browser.
- Link other pages as `/<module>/<slug>`; the served Markdown turns these into absolute `.md` URLs, and the content lint rejects dead ones.

## Evaluation (`evals/`)

- Settle prompts, checks and `evals/preferences.ts` before the runs, and never adjust them to the results. If one turns out wrong, fix it, say so on `/evals`, and apply it to both arms alike.
- Run `bun scripts/eval.ts validate <task>` after changing a fixed task.
- Publish every run, including failed ones and timeouts. Never edit a result file by hand; `record` scores a run again from its directory.
- After a new batch, rewrite the findings, limits and corrections in `src/app/evals/page.tsx`.
- Preferences are not correctness. Do not present a followed preference as better code.

## Verifying behaviour

After `bun run build && PORT=3000 bun run start`, check:

- `/<module>/<slug>.md` and `curl -H 'Accept: text/markdown' /<module>/<slug>` return `text/markdown`
- `/nope`, `/<module>/nope` and `/<module>/<slug>/extra` return HTTP 404
- `/<old-pillar>/<slug>` and its `.md` return a 308 to the module URL (`src/lib/legacy-urls.ts`)
- HTML responses carry `Content-Security-Policy`, `Strict-Transport-Security` and `X-Content-Type-Options`; page HTML also carries `Link: <…md>; rel="alternate"`
- `/.well-known/agent-skills/index.json` lists the skill, and its `digest` matches the SHA-256 of the `.tar.gz` it points to
- `/<module>/opengraph-image` and `/<module>/<slug>/opengraph-image` return `image/png`, and pages reference them in `og:image`
