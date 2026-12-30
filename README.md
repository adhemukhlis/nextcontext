# nextcontext

An opinionated way to build with Next.js 16, as a website that AI coding agents and developers can read directly. It gives reference rules, guides and ready-to-load context for the App Router with Cache Components. Every page is also available as Markdown and is indexed by `llms.txt`.

## Why this exists

This overlaps with the official Next.js documentation on purpose. The official docs have to cover every feature, every option and every way that still works, including legacy ones. That breadth is right for a framework's docs, but it is a poor context for an agent: too much to load, several valid ways to do the same thing, and no answer to "which one should I use?" The result is code that is overloaded and inconsistent from one task to the next.

Next.js itself is worth committing to. Its batteries are mature and complete, it is built for where the web is going, and it improves fast. nextcontext picks one way through it and states it firmly.

**One way per decision.** For each decision there is one recommended approach, and alternatives appear only as a "don't". Legacy conventions are left out: no Pages Router, no `middleware.ts`, no `dynamic`, `revalidate` or `fetchCache` segment config.

**No backward compatibility.** Much of the official docs' weight comes from supporting older ways that still work. A fresh project has no old code to stay compatible with, and a migration is worth doing only if it lands on the modern way. In both cases backward compatibility is cost without benefit, so nextcontext describes the target state only. For a migration, it is the destination, not a step-by-step path.

The principles behind that one way:

- **Best practice**: what the Next.js team currently recommends
- **First-class citizen**: framework features and file conventions over custom workarounds
- **Modern**: the latest stable APIs (App Router, Server Components, Cache Components, `proxy.ts`)
- **Discoverable**: readable by search engines and agents, not only by people
- **Hardened and optimized**: secure, static by default, and fast without extra tooling

What the content aims to be:

- **Lean**: each page is short enough to load whole, and covers only what you need to decide and act
- **Consistent**: the same patterns and names on every page, so code an agent writes from one page fits code written from another
- **Firm**: rules are stated as rules, not as options

## Constraints

Every page follows these. They are what makes the one way concrete.

**Scope**

- App Router only. The Pages Router is out of scope.
- Turbopack only. Webpack and Babel are out of scope: no `webpack` config, no Babel config or plugins.
- Stable APIs only. Experimental and canary features wait on a watch list until they are stable.
- No backward compatibility and no migration paths.

**Packages**

- Agnostic of third-party packages: no CSS framework, UI kit, auth library, ORM, i18n library, state library or data-fetching library.
- Allowed: **Biome** (lint and format), **Valibot** (validation), **date-fns** (dates) and **Playwright** (end-to-end tests). For agent tooling, the Next.js MCP server (`next-devtools-mcp`) is allowed as the path for optimizing and improving an app.
- Web Platform APIs before anything else: `fetch`, `Request`/`Response`, `FormData`, `URL`, Web Crypto, `Intl`.
- `server-only` and `client-only` are imported without installing them; Next.js handles them internally.

**Runtime and platform**

- Bun everywhere: package manager, script runner, test runner (`bun test`) and production runtime. The Next.js docs require Node.js 20.9+ and list Bun as a verified adapter, so pages say to test the production build on Bun.
- Bun's built-ins where they fit: `Bun.password` with Argon2id for passwords, `Bun.randomUUIDv7()` for record IDs, and `Bun.sql`, `bun:sqlite` and `Bun.Image` instead of `pg`, `better-sqlite3` and `sharp`.
- AES-GCM from Web Crypto for stored values that must be read back; SHA-256 for tokens that are only looked up.
- The Node.js runtime only, never Edge.
- Cache Components is always on (`cacheComponents: true`).
- Vendor-neutral: self-hosting first, no platform-specific APIs or `@vercel/*` packages.

**Code**

- TypeScript only, `strict`, with `typedRoutes`. No JavaScript snippets.
- Server-first: no client state library, and initial data is never fetched on the client.
- Valibot at every trust boundary: Server Actions, Route Handlers, `searchParams` and environment variables.
- The Data Access Layer is shown against an interface, never a specific database or ORM.
- date-fns for date arithmetic, `Intl.DateTimeFormat` for display.

nextcontext does not replace the official docs. Each page cites the nextjs.org pages it is based on, for anyone who needs the full picture.

- 51 reference pages across 14 modules, ordered as a learning path: Foundations, Routing, Navigation, Server and Client Components, Data Fetching, Caching, Mutations, Errors, Security, Server Endpoints, Discoverable, Assets and UI, Build, Deploy and Operate, Quality and Agents
- Most reference pages are about 540–600 tokens (characters ÷ 4), the longest about 1,200, and each cites its official nextjs.org sources
- 9 guides under `/guides`, up to about 1,750 tokens each: complete code for one feature, with links to the reference pages it applies
- Runtime dependencies: `next`, `react`, `react-dom`. Plain CSS, DM Mono for text and Cascadia Code for code through `next/font`, no client code of its own

Live: https://nextcontext.vercel.app (agents: https://nextcontext.vercel.app/llms.txt)

> Unofficial. Not affiliated with Vercel or the Next.js team.

## For agents

| URL                                             | Content                                                                     | Type               |
| ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------ |
| `/llms.txt`                                     | Index: pages by task, then one line per page with tokens and a revision     | `text/plain`       |
| `/llms-full.txt`                                | All pages in one file                                                       | `text/plain`       |
| `/<module>/llms.txt`                            | One module as a scoped context pack                                         | `text/plain`       |
| `/<module>/<slug>.md`                           | One page as Markdown                                                        | `text/markdown`    |
| `/<module>/<slug>` with `Accept: text/markdown` | Same Markdown as the `.md` URL. `/` and `/<module>` return their `llms.txt` | `text/markdown`    |
| `/index.json`                                   | Machine-readable catalog: URLs, tasks, revisions and token estimates        | `application/json` |
| `/.well-known/agent-skills/index.json`          | Skill discovery index; the skill is a `.tar.gz` with every page             | `application/json` |
| `/.well-known/search?q=<query>`                 | Best matching pages for keywords or a question                              | `text/markdown`    |
| `/mcp`                                          | MCP server over Streamable HTTP, read-only: `search_docs` and `read_page`   | `application/json` |
| `/.well-known/ai-catalog.json`                  | AI Catalog (ARD): the MCP Server Card at `/mcp/server-card`, skill, OpenAPI | `application/json` |
| `/.well-known/api-catalog`                      | API catalog (RFC 9727) of the search API and the MCP server                 | `application/json` |
| `/openapi.json`                                 | OpenAPI description of the search and page URLs                             | `application/json` |

To point a team's agents at it, add this line to their `AGENTS.md` or `CLAUDE.md`: `Before writing Next.js code, read https://<your-domain>/llms.txt, find the task under "By task" and fetch the .md pages it lists.`

To connect the MCP server to Claude Code: `claude mcp add --transport http nextcontext https://nextcontext.vercel.app/mcp`.

The search form in the header is also a [WebMCP](https://developer.chrome.com/docs/ai/webmcp) tool, for agents in the browser. It uses only form attributes. WebMCP is in an origin trial in Chrome, and this site is not registered for it, so the tool works only with `chrome://flags/#enable-webmcp-testing` on.

To install the same pages as a skill, for agents without network access: `bunx skills add https://nextcontext.vercel.app`. An installed skill is a copy; add it again to update. Prefer the `AGENTS.md` line where the network allows it.

A page's `rev` is a hash of its source file. It appears in `llms.txt`, `index.json` and the page's Markdown, so an agent can tell whether a saved copy is outdated. `robots.txt` allows AI crawlers by name. Its `Content-Signal` lines allow search, AI input and training.

## Run locally

Requires [Bun](https://bun.sh) 1.5+. The build downloads DM Mono and Cascadia Code from Google Fonts, so it needs network access; browsers load the fonts from this site.

```bash
bun install
bun run dev          # http://localhost:3000
bun run build        # production build: every page prerendered
bun run start        # serve the production build
```

Checks (CI runs the same ones on pushes and pull requests to `main`):

```bash
bunx biome ci .      # lint and format (Biome)
bun run check        # Biome rule list + content lint + snippet typecheck and lint
bun run typecheck    # route types + TypeScript 7
bun run test         # unit tests in src/ (bun test)
bun run build
bun run test:e2e     # browser tests in e2e/ (Playwright, headless)
```

The browser tests build the site, serve it on port 3000 and open it in the installed Chrome, so stop the dev server first. `bun run test:e2e:ui` opens them in the Playwright UI.

`.mcp.json` gives coding agents three MCP servers, all run with `bunx`: Chrome DevTools (performance traces, Lighthouse), Next.js DevTools (errors and routes of the running dev server) and Playwright (control of a page).

A weekly workflow also runs `bun run check:links` (source links resolve) and `bun run docs:inventory` (official docs pages added or removed since `docs/syllabus-inventory.tsv`).

## Configuration

| Variable   | When       | Purpose                                                                                                                                                                                                        |
| ---------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL` | build time | Public origin, such as `https://nextcontext.example.com`. It goes into canonical URLs, Open Graph, JSON-LD, the sitemap and `llms.txt`. Not needed on Vercel; elsewhere it defaults to `http://localhost:3000` |
| `PORT`     | runtime    | Port for `bun run start` and the Docker image (default `3000`)                                                                                                                                                 |

Pages are prerendered, so changing `SITE_URL` requires a rebuild.

## Deploy

### Vercel

Production runs at [nextcontext.vercel.app](https://nextcontext.vercel.app) and is deployed from `main` only; `vercel.json` turns off builds for every other branch. The build reads the domain from `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets, and fails if it is missing. Set `SITE_URL` in the project only to choose between several domains. Headers, rewrites and 404s all work on Vercel with `output: 'standalone'`.

### Docker (Coolify or any container host)

This is the recommended option because it keeps the security headers, the Markdown negotiation and the real 404 status codes.

```bash
docker build --build-arg SITE_URL=https://nextcontext.example.com -t nextcontext .
docker run -p 3000:3000 nextcontext
```

The image is multi-stage: Bun installs, builds and compiles, and the runtime stage holds one executable on a distroless base, run as a non-root user. `scripts/compile.ts` (`bun run compile`, after a build) packs the Bun runtime, `output: 'standalone'`, `.next/static` and `public` into that executable.

- It unpacks itself into the temporary directory when it starts, because the build output loads `next` from disk at runtime. With a read-only root filesystem, add `--tmpfs /tmp`.
- The image has no shell and no `curl`, so check the health of the container from outside it.
- An executable runs only on the operating system and architecture that built it.

In Coolify, choose the Dockerfile build pack, set `SITE_URL` as a build variable, expose port 3000, and turn off the health check that runs `curl` inside the container.

### Static snapshot

Use this for any static host, such as a live preview demo:

```bash
SITE_URL=https://demo.example.com bun run build
bun run export       # writes out/
```

`output: 'export'` is not used, because it requires `dynamic = 'force-static'` on Route Handlers, which Cache Components rejects. `scripts/export-static.ts` starts the production build once, fetches every route and writes the responses to `out/`. Pages are saved as `<path>.html`, which most static hosts serve without the extension.

A snapshot loses everything that needs a server:

- security headers (configure them on the host instead)
- redirects from the old pillar URLs
- `Accept: text/markdown` negotiation (the `.md` URLs still work)
- search and the MCP server, which run per request
- 404 status codes (`404.html` is included for hosts that use it)

### CDN in front

Markdown responses to `Accept: text/markdown` carry `Vary: Accept`. The Route Handlers set it, because on Vercel Next.js replaces a `Vary` from `headers()` on prerendered routes. HTML responses do not carry it: Next.js sets their `Vary` header itself. A CDN must therefore key its cache on `Accept` for `/`, `/<module>` and `/<module>/<slug>`, or it may serve HTML to agents. The `.md` URLs are not affected.

## How it works

```
content/<module>/<slug>.md     Markdown + frontmatter, read once at build; `guides/` holds the guides
src/assets/                    config files that pages link, served raw at /assets/<file>
src/lib/setup-files.ts         their URLs
src/lib/site.ts                site name, URL, module definitions
src/lib/legacy-urls.ts         old pillar URLs and their new paths
src/lib/tasks.ts               tasks and the pages to read for each
src/lib/skill.ts               the agent skill, packed from content/ at build
src/lib/content.ts             loader, token estimates, llms.txt builders
src/lib/search.ts              search index and ranking (BM25), in memory
src/lib/mcp.ts                 MCP server and its Server Card
src/lib/catalogs.ts            AI Catalog, API catalog and OpenAPI description
src/lib/markdown.tsx           ~160-line renderer for the trusted Markdown subset
.design/                       design system and the script that draws the figures
src/styles/                    design tokens and global CSS
public/figures/                figures of the site, drawn by .design/build.ts
src/app/                       pages, Route Handlers, metadata routes
next.config.ts                 redirects, rewrites, 404 routing, security headers
scripts/export-static.ts       static snapshot
```

How a request is served:

1. `redirects()` sends the old pillar URLs (HTML, `.md` and `llms.txt`) to their module URLs with a 308.
2. `beforeFiles` rewrites send `*.md` URLs and `Accept: text/markdown` requests, and the raw config files at `/assets/<file>`, to the internal Route Handlers under `/md`.
3. Pages, `llms.txt` routes, the sitemap and public files come from the prerendered build.
4. `afterFiles` rewrites send any unknown module or slug to `/_not-found`, so missing pages return a real 404 instead of a streamed 200. Cache Components does not support `dynamicParams = false`, so this is done in config.
5. Security headers (static CSP, HSTS, nosniff, frame-ancestors and others) and a `Link` header on HTML pages, to their Markdown version and to `llms.txt`, come from `headers()` in `next.config.ts`. There is no `proxy.ts`.
6. Only `/.well-known/search`, `/mcp` and the results on `/search` run per request. On Vercel, the CDN keeps search answers for a day or until the next deploy.

The CSP allows `'unsafe-inline'` scripts because Next.js inlines its bootstrap scripts. A nonce-based CSP would force every page to render dynamically and lose the static shell.

## Add or edit a page

1. Create `content/<module>/<slug>.md`:

   ```md
   ---
   title: Short Title
   description: One sentence, at most 140 characters
   order: 4
   updated: 2026-12-20
   ---

   One or two sentences on what this page decides.

   ## Outline      (optional: the complete list, when the topic is a set of files, names or options)
   ## Install & Setup      (optional instead of Outline: one ### per step, when the topic is a procedure)
   ## Rules
   ## Do / Don't   (or ## Decision)
   ## Snippet
   ## Gotchas
   ## Sources
   ```

2. Keep the whole file under about 2,300 characters (about 600 tokens). Use only the Markdown subset the renderer supports: `##`/`###` headings, paragraphs, flat lists, tables, fenced code, inline code, `**bold**`, links and `> ` notes.
3. Add the page to at least one task in `src/lib/tasks.ts`; `bun run check:content` fails otherwise.
4. Run `bun run build`. The new page, its `.md` URL, the `llms.txt` entries, the sitemap and the 404 rules all pick it up automatically.

To add a module, add it to `modules` in `src/lib/site.ts`, at its place in the learning path, create its folder under `content/`, and draw its figure in `.design/build.ts`. To move or rename a page, add its old path to `src/lib/legacy-urls.ts`; the build fails if a redirect points to a missing page.

## Evaluate it

`evals/` holds the tasks behind [`/evals`](https://nextcontext.vercel.app/evals). An agent does each task in an empty directory, with and without the nextcontext lines in its `AGENTS.md`. Both arms have the official docs that ship with Next.js.

- `evals/tasks/<task>/`: a fixed task, with its prompt, starter files, behaviour checks and a reference solution
- `evals/open/<task>/`: an open task, with a prompt that leaves the choices to the agent
- `evals/preferences.ts`: the choices that open tasks are scored on, read from the source code
- `evals/results/`: one JSON file per run, which `/evals` reads at build time

```bash
bun scripts/eval.ts validate guestbook   # the reference solution passes, the starter fails
bun scripts/eval.ts run guestbook with 1 # one run
bun scripts/eval.ts all tasks 3          # every fixed task, both arms, three times
bun scripts/eval.ts all open 3
bun scripts/eval.ts record guestbook with 1 <app directory> # score a run again, or one that timed out
```

Runs need the `claude` CLI and use your own account. `all` skips results that exist, so delete the files you want to replace, or set `EVAL_ROUND=round-2` to keep the new results in a folder of their own. `EVAL_DIR` sets the working directory, which keeps each agent's code and transcript.

## License and attribution

Code and content are under the [MIT License](LICENSE); the fonts in `src/fonts/` keep their own [OFL](src/fonts/OFL.txt). All wording is original. Each page links to the official Next.js documentation it is based on. Next.js is a trademark of Vercel, Inc.
