# nextref

An opinionated way to build with Next.js 16, as a website that AI coding agents and developers can read directly. It gives reference rules, guides and ready-to-load context for the App Router with Cache Components. Every page is also available as Markdown and is indexed by `llms.txt`.

## Why this exists

This overlaps with the official Next.js documentation on purpose. The official docs have to cover every feature, every option and every way that still works, including legacy ones. That breadth is right for a framework's docs, but it is a poor context for an agent: too much to load, several valid ways to do the same thing, and no answer to "which one should I use?" The result is code that is overloaded and inconsistent from one task to the next.

Next.js itself is worth committing to. Its batteries are mature and complete, it is built for where the web is going, and it improves fast. nextref picks one way through it and states it firmly.

**One way per decision.** For each decision there is one recommended approach, and alternatives appear only as a "don't". Legacy conventions are left out: no Pages Router, no `middleware.ts`, no `dynamic`, `revalidate` or `fetchCache` segment config.

**No backward compatibility.** Much of the official docs' weight comes from supporting older ways that still work. A fresh project has no old code to stay compatible with, and a migration is worth doing only if it lands on the modern way. In both cases backward compatibility is cost without benefit, so nextref describes the target state only. For a migration, it is the destination, not a step-by-step path.

**Agnostic of third-party packages.** The one way is built from Next.js, React and Web Platform APIs. A page never depends on a CSS framework, UI kit, auth library, ORM, i18n library, state library or data-fetching library. The only packages nextref assumes are **Biome** for lint and format, **Valibot** for validation and **date-fns** for dates. The App Router is the only router and Turbopack the only bundler: the Pages Router, webpack and Babel are out of scope.

What that one way follows:

- **Best practice**: what the Next.js team currently recommends
- **First-class citizen**: framework features and file conventions over custom workarounds
- **Modern**: the latest stable APIs (App Router, Server Components, Cache Components, `proxy.ts`)
- **Ideal**: secure, static by default, and fast without extra tooling

What the content aims to be:

- **Lean**: each page is short enough to load whole, and covers only what you need to decide and act
- **Consistent**: the same patterns and names on every page, so code an agent writes from one page fits code written from another
- **Firm**: rules are stated as rules, not as options

nextref does not replace the official docs. Each page cites the nextjs.org pages it is based on, for anyone who needs the full picture.

- 15 pages across 5 pillars: Discoverable, Best Practice, First Class Citizen, Hardening, Optimization
- Each page is about 540–600 tokens (characters ÷ 4) and cites its official nextjs.org sources
- Runtime dependencies: `next`, `react`, `react-dom`. Plain CSS, system fonts, no client code of its own

Live: https://nextcontext.vercel.app (agents: https://nextcontext.vercel.app/llms.txt)

> Unofficial. Not affiliated with Vercel or the Next.js team.

## For agents

| URL                                             | Content                                                                     | Type               |
| ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------ |
| `/llms.txt`                                     | Index: one line per page with a description and a token estimate            | `text/plain`       |
| `/llms-full.txt`                                | All pages in one file                                                       | `text/plain`       |
| `/<pillar>/llms.txt`                            | One pillar as a scoped context pack                                         | `text/plain`       |
| `/<pillar>/<slug>.md`                           | One page as Markdown                                                        | `text/markdown`    |
| `/<pillar>/<slug>` with `Accept: text/markdown` | Same Markdown as the `.md` URL. `/` and `/<pillar>` return their `llms.txt` | `text/markdown`    |
| `/index.json`                                   | Machine-readable catalog with URLs and token estimates                      | `application/json` |

To point a team's agents at it, add this line to their `AGENTS.md` or `CLAUDE.md`: `Before writing Next.js code, read https://<your-domain>/llms.txt and fetch the relevant .md pages.`

## Run locally

Requires [Bun](https://bun.sh) 1.5+.

```bash
bun install
bun run dev          # http://localhost:3000
bun run build        # production build: every route prerendered
bun run start        # serve the production build
```

Checks (CI runs the same ones on pushes and pull requests to `main`):

```bash
bunx biome ci .      # lint and format (Biome)
bun run typecheck    # route types + TypeScript 7
bun run build
```

## Configuration

| Variable   | When       | Purpose                                                                                                                                                                                                                                 |
| ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL` | build time | Public origin, such as `https://nextref.example.com`. It goes into canonical URLs, Open Graph, JSON-LD, the sitemap and `llms.txt`. Defaults to `https://nextcontext.vercel.app` on Vercel builds and `http://localhost:3000` elsewhere |
| `PORT`     | runtime    | Port for `bun run start` and the Docker image (default `3000`)                                                                                                                                                                          |

Pages are prerendered, so changing `SITE_URL` requires a rebuild.

## Deploy

### Vercel

Production runs at [nextcontext.vercel.app](https://nextcontext.vercel.app) and is deployed from `main`. Vercel builds use that domain as `SITE_URL` unless the project sets `SITE_URL` itself, so set it there if the domain changes. Headers, rewrites and 404s all work on Vercel with `output: 'standalone'`.

### Docker (Coolify or any container host)

This is the recommended option because it keeps the security headers, the Markdown negotiation and the real 404 status codes.

```bash
docker build --build-arg SITE_URL=https://nextref.example.com -t nextref .
docker run -p 3000:3000 nextref
```

The image is multi-stage: Bun installs and builds, then the runtime stage copies only `output: 'standalone'`, `.next/static` and `public`, and runs `bun server.js` as the non-root `bun` user. In Coolify, choose the Dockerfile build pack, set `SITE_URL` as a build variable, and expose port 3000.

### Static snapshot

Use this for any static host, such as a live preview demo:

```bash
SITE_URL=https://demo.example.com bun run build
bun run export       # writes out/
```

`output: 'export'` is not used, because it requires `dynamic = 'force-static'` on Route Handlers, which Cache Components rejects. `scripts/export-static.ts` starts the production build once, fetches every route and writes the responses to `out/`. Pages are saved as `<path>.html`, which most static hosts serve without the extension.

A snapshot loses everything that needs a server:

- security headers (configure them on the host instead)
- `Accept: text/markdown` negotiation (the `.md` URLs still work)
- 404 status codes (`404.html` is included for hosts that use it)

### CDN in front

Next.js sets its own `Vary` header, which does not include `Accept`. A CDN must vary its cache key on `Accept` itself, or it may serve Markdown to browsers or HTML to agents. The `.md` URLs are not affected.

## How it works

```
content/<pillar>/<slug>.md     Markdown + frontmatter, read once at build
src/lib/site.ts                site name, URL, pillar definitions
src/lib/content.ts             loader, token estimates, llms.txt builders
src/lib/markdown.tsx           ~160-line renderer for the trusted Markdown subset
src/app/                       pages, Route Handlers, metadata routes
next.config.ts                 rewrites, 404 routing, security headers
scripts/export-static.ts       static snapshot
```

How a request is served:

1. `beforeFiles` rewrites send `*.md` URLs and `Accept: text/markdown` requests to the internal Route Handler `/md/[pillar]/[slug]`.
2. Pages, `llms.txt` routes, the sitemap and public files come from the prerendered build.
3. `afterFiles` rewrites send any unknown pillar or slug to `/_not-found`, so missing pages return a real 404 instead of a streamed 200. Cache Components does not support `dynamicParams = false`, so this is done in config.
4. Security headers (static CSP, HSTS, nosniff, frame-ancestors and others) come from `headers()` in `next.config.ts`. There is no `proxy.ts`, so nothing runs per request.

The CSP allows `'unsafe-inline'` scripts because Next.js inlines its bootstrap scripts. A nonce-based CSP would force every page to render dynamically and lose the static shell.

## Add or edit a page

1. Create `content/<pillar>/<slug>.md`:

   ```md
   ---
   title: Short Title
   description: One sentence, at most 140 characters
   order: 4
   ---

   One or two sentences on what this page decides.

   ## Rules
   ## Do / Don't   (or ## Decision)
   ## Snippet
   ## Gotchas
   ## Sources
   ```

2. Keep the whole file under about 2,300 characters (about 600 tokens). Use only the Markdown subset the renderer supports: `##`/`###` headings, paragraphs, flat lists, tables, fenced code, inline code, `**bold**` and links.
3. Run `bun run build`. The new page, its `.md` URL, the `llms.txt` entries, the sitemap and the 404 rules all pick it up automatically.

To add a pillar, add it to `pillars` in `src/lib/site.ts` and create its folder under `content/`.

## Licence and attribution

All wording is original. Each page links to the official Next.js documentation it is based on. Next.js is a trademark of Vercel, Inc.
