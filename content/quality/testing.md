---
title: Testing
description: Cover plain logic with bun test and everything that renders with Playwright against a production build
order: 1
updated: 2026-12-22
---

Two tools are enough: `bun test` for functions, Playwright for pages.

## Rules

- Unit-test functions with inputs and outputs: schemas, formatting, DAL rules.
- Test pages, async Server Components, Server Actions and caching with Playwright.
- Run Playwright against `next build` and `next start`; `next dev` caches differently.
- Find elements by role and name; it also skips routes that Cache Components keeps hidden.
- Keep unit tests in `src/` and browser tests in `e2e/`; `bun test` picks up `*.spec.ts` too.

## Do / Don't

| Do | Don't |
| --- | --- |
| `bun test`, Playwright | Jest, Vitest, Cypress |
| `expect(locator).toBeVisible()`, which waits | `waitForTimeout()` |
| Stub `server-only` in a preload file | Drop the import from the module |

## Snippet

```ts
// playwright.config.ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
	testDir: 'e2e',
	use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' },
	webServer: {
		command: 'bun run build && bun run start',
		url: 'http://localhost:3000',
		timeout: 180_000,
	},
})
```

```ts
// e2e/sign-in.spec.ts
import { expect, test } from '@playwright/test'

test('visitors must sign in', async ({ page }) => {
	await page.goto('/dashboard')
	await expect(page).toHaveURL('/login')
	await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})
```

```ts
// test/setup.ts, run with: bun test ./src --preload ./test/setup.ts
import { mock } from 'bun:test'

mock.module('server-only', () => ({}))
```

## Gotchas

- Without the stub, `bun test` cannot resolve `server-only`; Next.js provides it only in builds.
- `page.locator('h1')` can match a hidden previous page; add `.filter({ visible: true })`.
- `next build` type-checks test files too: install `@types/bun` and add `"types": ["bun"]` to `tsconfig.json`.
- A streamed page answers 200 even if it fails later; assert on content.

## Sources

- [Testing](https://nextjs.org/docs/app/guides/testing)
- [Playwright](https://nextjs.org/docs/app/guides/testing/playwright)
- [Preserving UI state](https://nextjs.org/docs/app/guides/preserving-ui-state)
