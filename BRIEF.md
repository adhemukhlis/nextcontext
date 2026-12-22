# BRIEF.md

Where this repository is going. README.md says what nextcontext is and why; AGENTS.md says how agents work on it. This file says what to work on next and what not to.

Status: all six phases done, 2026-12-22.

## Goal

nextcontext is an agent-friendly website: a source AI agents can fetch directly for how to apply Next.js. It should be what an agent reads before it writes Next.js 16 code, so that agents build the same way from one task to the next.

What it carries is taste, not only correctness. Current agents already write working Next.js 16 code from the bundled official docs. Where several ways work, nextcontext picks one, and success means that agents follow it consistently. It must never make their code less correct.

It serves three kinds of content, all readable by people and fetchable as Markdown by agents:

| Kind          | Answers                    | Shape                                                                                                              | Today                    |
| ------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| **Reference** | What is the rule?          | Short normative page: rules, do/don't, snippet, gotchas, sources                                                   | 50 pages                 |
| **Guide**     | How do I build X?          | Step-by-step implementation of a common feature, linking the reference pages it applies                            | 9 guides                 |
| **Context**   | What should my agent load? | Packs sized for a context window: `llms.txt`, per-module and per-task packs, drop-in `AGENTS.md`/`CLAUDE.md` lines | task index, packs, skill |

Every direction below serves one of three things: **cover** the decisions agents have to make, **prove** the content is correct, and **show** that agents follow it.

## Where we are

- 50 reference pages across 14 modules, each about 540–600 tokens, with sources and a per-page `updated` date
- `llms.txt` with a task index and page revisions, per-module packs, an installable skill, `.md` URLs, `Accept: text/markdown`, `index.json`, `Link: rel="alternate"` headers
- Per-page Open Graph images, JSON-LD, sitemap; every route prerendered; three runtime dependencies; no client code
- Philosophy and constraints in README; full syllabus in [`docs/syllabus.md`](docs/syllabus.md), built from all 320 official App Router docs pages
- Deployed on Vercel at nextcontext.vercel.app; Docker and static snapshot supported
- CI checks the content format, constraints and snippet types; claims are still reviewed by hand

## Plan

Six phases, in order. Each phase lands on `development` and reaches `main` through one pull request from `development`. A phase is done only when its "done when" holds and lint, typecheck and build pass.

### Phase 0. Remaining decisions

Decided with the maintainer on 2026-12-22.

| Question                                  | Decision                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| Old pillar URLs after the move to modules | 308 redirects for HTML, `.md` and `llms.txt`, listed in `src/lib/legacy-urls.ts`            |
| Guide budget and placement                | ~1,750 tokens under `/guides/<slug>`, with its own `llms.txt` section                       |
| AI crawler policy in `robots.txt`         | Explicitly allow AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) |
| Name and domain                           | **nextcontext** for the repo, the site name and the domain                                  |
| Version policy                            | Latest Next.js minor only; content is updated in place on each release                      |
| Eval runner                               | By hand, with Sonnet                                                                        |
| `Vary: Accept` on HTML                    | Accept the limitation (Next.js overwrites `Vary` on HTML); no `proxy.ts` for it             |

### Phase 1. Guardrails

Status: done 2026-12-21. Content lint, constraint lint and snippet typecheck run in CI; links and the docs inventory run weekly.

The more pages there are, the more it costs to keep them correct, so the checks come before the 33 new pages.

1. **Content lint** (`scripts/check-content.ts`, in CI): frontmatter `title`, `description` (≤ 140 characters), `order`, `updated`; file ≤ ~2,300 characters; section order; the renderer's Markdown subset only; at least one nextjs.org source.
2. **Constraint lint** (same script): snippets import only from `next`, `react`, Web Platform APIs, `valibot`, `date-fns`, `@playwright/test` and `bun:test`; no legacy APIs (`export const dynamic`, `revalidate`, `fetchCache`, `runtime`, `middleware.ts`, `getServerSideProps`, `unstable_cache`) outside "Don't" lines.
3. **Compiled snippets**: extract `ts`/`tsx` fences into a fixture and run `tsc`. Needs `valibot` and `date-fns` as dev dependencies, which AGENTS.md says to ask for first.
4. **Source links**: a scheduled workflow checks that every cited nextjs.org URL resolves.
5. **Docs inventory script** (`scripts/docs-inventory.ts`): fetches the official `llms.txt`, diffs it against `docs/syllabus-inventory.tsv`, and lists new, removed and renamed pages. Run on each Next.js release; not part of the build.

Done when CI fails on an over-budget page, a forbidden import, a legacy API in a rule, a snippet that does not compile, or a dead source link.

### Phase 2. Restructure from pillars to modules

Status: done 2026-12-22, except renaming the GitHub repository. A module is listed on the site once it has a page, so 10 of the 14 existed then; phase 3 added the rest. Old pillar indexes redirect to `/` and their `llms.txt` to `/llms.txt`.

1. Rename the project to **nextcontext**: `site.name`, README, `package.json`, titles and Open Graph. Renaming the GitHub repository is a manual step for the maintainer.
2. Replace `pillars` with `modules` in `src/lib/site.ts`, in learning-path order, and move `content/<pillar>/` to `content/<module>/`.
3. URLs become `/<module>/<slug>`; navigation, breadcrumbs, `llms.txt` sections, per-module packs, sitemap, Open Graph images and the 404 rules follow.
4. Redirect every old URL (HTML, `.md`, pillar `llms.txt`) with a 308 in `next.config.ts`.
5. Split `route-handlers-proxy` into `route-handlers` and `proxy`.
6. Make the `Do / Don't` or `Decision` section required again in `scripts/check-content.ts`, and give the pages that lack it their "Don't" lines.
7. Bring the 14 existing pages in line with the constraints and 16.5: TypeScript-only snippets, Valibot, "Don't" lines from the syllabus map, Partial Prefetching and App Shell where relevant. Known: `static-shell-ppr` states `partialPrefetching: true` as a blanket rule, but the decision is to explain when to use it and when not.
8. Update README (pillars become the principles, not the navigation), AGENTS and `index.json`.

Done when every old URL redirects or 404s as decided, every page passes phase 1, and the route table has no ƒ.

### Phase 3. Reference pages, module by module

Status: done 2026-12-22. All 33 pages are written, none was merged into another; `dependencies` and `after` stay their own pages.

Write the 33 new pages from the syllabus. Each page: verify against the current docs, write in our own words, apply the constraints, pass phase 1, set `updated`.

Order, by how often agents get it wrong and how much else depends on it:

1. Foundations (`project-setup`, `project-structure`, `mental-model`, `environment-variables`, `dependencies`)
2. Caching and Data (`cache-life-tags`, `private-remote-caches`, `keeping-pages-static`, `cdn-caching`, `streaming-suspense`, `request-apis`)
3. Mutations and Errors (`forms`, `revalidation`, `after`, `error-handling`)
4. Routing and Navigation (`dynamic-routes`, `parallel-intercepting-routes`, `internationalization`, `link-prefetching`, `instant-navigation`, `navigation-hooks`, `redirects`, `view-transitions-ui-state`)
5. Components and Security (`interactivity`, `authentication`)
6. Server endpoints (`backend-for-frontend`)
7. Assets, Operate and Quality (`styling`, `web-vitals-analytics`, `deploying`, `observability`, `testing`, `debugging-devtools`, `coding-agents`)

While writing, merge pages that turn out too thin; the syllabus has no quota.

Done when every syllabus page exists or was merged on purpose, and the syllabus is updated to match.

### Phase 4. Guides

Status: done, 2026-12-22. Written: the content type, `form-server-action`, `cached-listing`, and native authentication as five guides (`sessions-passwords`, `sign-in-pages`, `google-sign-in`, `one-time-codes`, `passkeys`), `multilingual-site` and `docker-cdn`. The Docker guide ran in OrbStack behind nginx with a stand-in purge API, not behind Cloudflare itself.

1. Add the guide content type: budget and placement from phase 0, the same Markdown endpoints, its own `llms.txt` section.
2. Write the five guides: form with a Server Action; authentication with a DAL; cached listing with tag revalidation; internationalized site; self-hosting with Docker behind a CDN. Multi-tenant waits for the official page.
   - The authentication guide stays native, with no auth or session library (decided 2026-12-22): sessions, Argon2id passwords (`Bun.password`), AES-GCM for stored secrets, OAuth with PKCE, TOTP and passkeys, built only on `fetch`, Web Crypto, `node:crypto` and the browser's WebAuthn API. A prototype confirmed that the built-in crypto covers all of them on Bun and Node.js. Written as five guides that build on each other. Google sign-in was tested against a stand-in provider that checks PKCE, not against Google itself.
3. Each guide ends in working code and links the reference pages it applies instead of restating them.

Done when each guide's code builds in a scratch app with no ƒ routes it did not ask for.

### Phase 5. Context for agents

Status: done, 2026-12-22. A Sonnet agent given only `llms.txt` picked the expected pages for 12 of 12 requests worded differently from the index, with one or two pages each. The official `skills` CLI installs the package from a local build. Next.js reports better eval results for `AGENTS.md` than for skills, so the `AGENTS.md` line stays the recommended way and the skill is for agents without network access.

1. **By-task index** in `/llms.txt`: "build a form" → `server-actions`, `forms`, `data-access-layer`, so an agent fetches two or three pages.
2. **Change signals**: a content hash per page in `index.json` and `llms.txt`, next to `updated`.
3. **Drop-in packs**: copy-ready lines for `AGENTS.md` and `CLAUDE.md` on the `coding-agents` page, and a skill package generated from `content/` at build time.
4. **robots.txt** AI crawler rules, as decided in phase 0.

Done when an agent given only `/llms.txt` can pick the right pages for a task without loading `llms-full.txt`.

### Phase 6. Show what it changes

1. Ten fixed tasks with automated behaviour checks, run with and without nextcontext, three times each. They guard correctness: following nextcontext must not break anything.
2. Two open tasks that leave the choices to the agent, run the same way and scored on 24 preferences and on how alike the runs are. The focus moved here on 2026-12-22, because both arms passed the fixed tasks: what nextcontext adds is taste, not correctness.
3. Publish the method and results at `/evals`; rerun when content changes.

Status: done, 2026-12-22, with 72 Sonnet runs. Agents follow the preferences 69% of the time with nextcontext and 29% without. Correctness is a tie. Consistency did not improve: two runs of one task agree on 83% of the choices with nextcontext and 90% without, so the goal above is only half met.

Done when the results page exists and the run is repeatable.

### Ongoing

- On each Next.js release: run the docs inventory script, update the syllabus and the affected pages, bump `site.nextVersion`.
- Keep the site itself an example of its rules: no experimental flags, no ignored build errors, every route static.

## Not doing

- Becoming a full mirror of the Next.js docs. A page exists only if it carries a decision or a rule.
- Presenting alternatives as equals. Each decision has one recommended way; others appear only as "don't".
- Legacy conventions: Pages Router, `middleware.ts`, the legacy segment config (`dynamic`, `revalidate`, `fetchCache`), or migration paths to the modern APIs.
- Hosting an MCP server or any endpoint that needs POST or per-request work, because every route must stay prerendered. (Recommending the Next.js MCP server to readers is fine.)
- Search, comments, analytics or anything else that needs client code.
- New runtime dependencies. Tooling is written as Bun scripts using what is already installed; ask before adding anything.

## Settled

- **Pitfalls format**: "Don't" lines inside each page, mapped in the syllabus; no separate pillar.
- **Structure, constraints, testing, Bun, Partial Prefetching**: see the Decisions table in [`docs/syllabus.md`](docs/syllabus.md).
