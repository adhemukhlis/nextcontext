---
title: Coding Agents
description: Give agents version-matched docs, a view of the running app, and commands that prove a change works
order: 3
updated: 2026-12-22
---

Agents write old Next.js from memory. Give them current rules and a way to check their work.

## Rules

- Keep the block that `next dev` writes to `AGENTS.md`, and commit it; it points to the docs in `node_modules/next/dist/docs/`.
- Add your own rules outside its markers: commands, constraints and nextcontext. If a tool reads only `CLAUDE.md`, put `@AGENTS.md` there.
- Prefer `AGENTS.md` to a skill; it scored better in Next.js evals.
- Install the Next.js MCP server, so agents read errors and routes from the running app.
- Reuse the running dev server; its URL is in `.next/dev/lock`.
- Require lint, typecheck, build and tests before an agent says it is done.

## Decision

| The agent needs | Use |
| --- | --- |
| Which way to choose | nextcontext, one `.md` page per decision |
| The same, offline | The nextcontext skill |
| Every option of an API | The bundled docs; search `llms.txt` there |
| Current errors and logs | MCP `get_errors`, `get_logs` |
| Whether the code compiles | MCP `get_compilation_issues`, faster than a build |
| What the page looks like | A browser tool or Playwright |

## Snippet

```json
{
	"mcpServers": {
		"next-devtools": {
			"command": "bunx",
			"args": ["next-devtools-mcp@latest"]
		}
	}
}
```

```md
Before writing Next.js code, read https://nextcontext.vercel.app/llms.txt,
find the task under "By task" and fetch the .md pages it lists.

- Bun only. Run `bun run typecheck`, `bun run build` and `bun test` before finishing.
- Next.js 16 with Cache Components: no `dynamic` or `revalidate` exports, and `proxy.ts` for request logic.
```

```bash
bunx skills add https://nextcontext.vercel.app
```

## Gotchas

- The snippets are `.mcp.json`, lines for `AGENTS.md`, and the optional skill, which is a copy: add it again to update.
- `get_errors` and `get_page_metadata` need the page open in a browser.
- `/_next/mcp` exists only in `next dev`; never expose that server publicly.

## Sources

- [AI coding agents](https://nextjs.org/docs/app/guides/ai-agents)
- [Next.js MCP server](https://nextjs.org/docs/app/guides/mcp)
- [Agent Skills](https://agentskills.io/specification)
