---
title: Project Setup
description: Create a new Next.js app and configure it before you write the first feature
order: 1
updated: 2026-12-29
---

Do this once, at the start. The other pages assume this setup.

## Install & Setup

### 1. Check Bun

```bash
bun --version
```

If it prints a version, go to step 2. Install Bun only if the command is not found, then open a new terminal:

```bash
curl -fsSL https://bun.com/install | bash
```

For Windows or Homebrew, use the command in [Bun installation](https://bun.com/docs/installation).

### 2. Create the project

```bash
bun create next-app@latest my-app \
  --app \
  --src-dir \
  --typescript \
  --import-alias "@/*" \
  --react-compiler \
  --cache-components \
  --biome \
  --use-bun
cd my-app
```

### 3. Create `bunfig.toml`

Copy [bunfig.toml](/assets/bunfig-toml) to the root, then run `bun install`.

> - Keep `bun = true`: it runs every script on Bun instead of Node.js.
> - Keep `globalStore = false`: Turbopack cannot resolve packages outside the project.

### 4. Merge into `next.config.ts`

Add the options in [next.config.ts](/assets/next-config-ts), and keep the ones the file already has.

> - `reactStrictMode: false`: it avoids the double render in development.
> - `ignoreBuildErrors: true`: `typecheck` runs on its own.

### 5. Merge into `tsconfig.json`

Run `bun add -d @types/bun` first, then add the options in [tsconfig.json](/assets/tsconfig-json).

### 6. Set up Git

Commit `bun.lock`, and replace `.gitignore` with [this one](/assets/gitignore).

### 7. Set up environment variables

Copy [.env.example](/assets/env-example) to the root, then create the file for the real values:

```bash
cp .env.example .env.local
```

> - Commit `.env.example`, never `.env.local`.
> - Add each new variable to both files, with a placeholder in `.env.example`, and validate it as in [Environment Variables](/foundations/environment-variables).

### 8. Set up Biome

```bash
bun add -dE @biomejs/biome@latest
rm biome.json
```

Copy [biome.jsonc](/assets/biome-jsonc) to the root, then run `bunx biome migrate --write`. It enforces [Code Style](/foundations/code-style).

> - It uses no preset: every active rule has its own line.
> - Rewrite the hex colors in `globals.css` as `oklch()`; Biome cannot fix them.

### 9. Merge into `package.json`

Add the scripts and `browserslist` in [package.json](/assets/package-json).

> - `start` runs the standalone server, because `next start` does not support `output: 'standalone'`. The build leaves out `public` and `.next/static`, so `start` copies them first.
> - In `browserslist`, replace `ID` with the country code of your users.

### 10. Check

```bash
bun run fix && bun run lint && bun run typecheck && bun run build
```

## Rules

- Replace the generated `AGENTS.md` as in [Coding Agents](/quality/coding-agents).
- Set `lang` on `<html>` to the content's language.
- Run `lint` and `typecheck` in CI before `build`; the build does neither.
- Upgrade with `bunx next upgrade`; do not bump `next` alone.
- Configure Next.js in `next.config.ts` only; do not add a custom server or another bundler.

## Gotchas

- With `typedRoutes`, cast a non-literal `href` with `as Route`.
- `next typegen` loads `next.config.ts`, so CI needs the variables it reads.

## Sources

- [Installation](https://nextjs.org/docs/app/getting-started/installation)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [reactCompiler](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler)
- [TypeScript](https://nextjs.org/docs/app/api-reference/config/typescript)
- [Supported browsers](https://nextjs.org/docs/architecture/supported-browsers)
- [bunfig.toml](https://bun.com/docs/runtime/bunfig)
