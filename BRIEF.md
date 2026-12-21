# BRIEF.md

Where this repository is going. README.md says what nextref is and why; AGENTS.md says how agents work on it. This file says what to work on next and what not to.

Status: draft, 2026-12-21.

## Goal

nextref is an agent-friendly website: a source AI agents can fetch directly for how to apply Next.js. It should be what an agent reads before it writes Next.js 16 code, and it should measurably reduce the mistakes agents make.

It serves three kinds of content, all readable by people and fetchable as Markdown by agents:

| Kind          | Answers                    | Shape                                                                                                              | Today                    |
| ------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------ |
| **Reference** | What is the rule?          | Short normative page: rules, do/don't, snippet, gotchas, sources                                                   | 15 pages                 |
| **Guide**     | How do I build X?          | Step-by-step implementation of a common feature, linking the reference pages it applies                            | none                     |
| **Context**   | What should my agent load? | Packs sized for a context window: `llms.txt`, per-pillar and per-task packs, drop-in `AGENTS.md`/`CLAUDE.md` lines | indexes and pillar packs |

Every direction below serves one of three things: **cover** what agents get wrong, **prove** the content is correct, and **show** that it helps.

## Where we are

- 15 pages across 5 pillars, each about 540–600 tokens, with sources
- `llms.txt`, per-pillar packs, `.md` URLs, `Accept: text/markdown`, `index.json`
- Fully prerendered, three runtime dependencies, no client code
- Deployed on Vercel at nextcontext.vercel.app; Docker and static snapshot supported
- Content correctness relies on manual review only

## Direction, in order

### 1. Guard the content (first, before adding pages)

The more pages there are, the more it costs to keep them correct. Automate the checks before growing.

- **Content lint** (`scripts/check-content.ts`, run in CI): required frontmatter, `description` ≤ 140 characters, file ≤ ~2,300 characters, section order, only the supported Markdown subset, every page has at least one nextjs.org source.
- **Compiled snippets**: extract `ts`/`tsx` fences from `content/` into a fixture app and run `tsc` (and `next build` where a snippet is a whole route). A snippet that no longer compiles fails CI.
- **Source links**: a scheduled CI job checks that every cited nextjs.org URL still resolves.

Done when CI fails on an over-budget page, a broken snippet or a dead source link.

### 2. Cover what agents get wrong

- **New pillar: Pitfalls.** Mistakes agents repeat on Next.js 16, each as wrong → right with the reason: route segment config under Cache Components, `middleware.ts` instead of `proxy.ts`, Pages Router APIs in the App Router, un-awaited `params`/`searchParams`, `'use client'` placed too high, reading request data inside cached scope.
- **Gaps in existing pillars**: streaming and `loading.tsx`; errors (`error.tsx`, `not-found`, `forbidden()`, `unauthorized()`); revalidation (`updateTag`, `revalidateTag`, `refresh`); `after()`; instrumentation; environment variables.

Legacy APIs appear only as "don't" lines that point to the modern way, never as how-to content. There are no migration guides: for a migration, nextref is the target state, not the path.

Each new page follows the AGENTS.md content rules and passes step 1.

### 3. Add guides

Reference pages say what the rules are; guides show them applied together. Start with the features agents are most often asked to build:

- a form with a Server Action, validation and revalidation
- authentication with a Data Access Layer and protected routes
- a cached product or blog listing with tag-based revalidation
- self-hosting with Docker behind a CDN

A guide is a sequence of steps with code, ends in a working result, and links every reference page it relies on instead of restating its rules. It is served like any other page: HTML, `.md` URL, and an entry in `llms.txt`.

### 4. Make the context easier to consume

All of this stays static (prerendered, no request reading).

- **By-task index**: a section in `/llms.txt` mapping tasks to pages (for example, "build a form" → Server Actions, Data Access Layer), so an agent fetches the right two pages instead of all fifteen.
- **Change signals**: a content hash and `lastmod` per page in `index.json` and `llms.txt`, so agents and caches know what changed.
- **Drop-in packs**: generated snippets for `AGENTS.md`/`CLAUDE.md`, and a skill package built from `content/` at build time.

### 5. Show that it helps

- An eval set of about 10 Next.js 16 tasks, run by an agent with and without nextref.
- Score: builds, uses no forbidden APIs, keeps routes static, follows the relevant rules.
- Publish the method and results on the site; rerun when content changes.

## Not doing

- Becoming a full mirror of the Next.js docs. A page exists only if it carries a decision or a rule.
- Presenting alternatives as equals. Each decision has one recommended way; others appear only as "don't".
- Legacy conventions: Pages Router, `middleware.ts`, route segment config, or migration paths to the modern APIs.
- An MCP server or any endpoint that needs POST or per-request work, because every route must stay prerendered.
- Search, comments, analytics or anything else that needs client code.
- New runtime dependencies. Tooling for steps 1–5 is written as Bun scripts using what is already installed; ask before adding anything.

## Open decisions

- **Name and domain**: the project is `nextref` but production is `nextcontext.vercel.app`. Pick one name for the repo, the site and a custom domain.
- **Version policy**: track only the latest Next.js minor, or keep versioned paths (for example `/16.5/`) once 16.6 or 17 ships.
- **Pitfalls format**: its own pillar, or "don't" lines inside each existing page. In-page fits the lean principle better, since an agent then loads the rule and its pitfall together.
- **Guide budget and placement**: guides are longer than the ~600-token reference budget. Set their limit (for example ~1,500 tokens) and decide whether they live under a `/guides` section or inside the pillars.
- **Eval runner**: which agent and model run the evals, and where (CI or by hand).
