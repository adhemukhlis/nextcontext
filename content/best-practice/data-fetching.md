---

title: Data Fetching
description: Fetch in Server Components near where data is used, run requests in parallel, and stream with Suspense
order: 2
updated: 2026-12-20
---

Decides where data is fetched, how requests are ordered, and where loading boundaries go.

## Rules

- Fetch in the Server Component that renders the data; identical `fetch` calls are memoized.
- Start independent requests first, then await them together with **Promise.all**.
- Wrap DB or ORM helpers in React `cache()` to share one result per request.
- Put `<Suspense>` close to slow reads; treat `loading.tsx` as a page-wide fallback.
- To stream into a Client Component, pass the unawaited promise and read it with `use()`.
- `params` and `searchParams` are promises; await them in a child inside `<Suspense>`.
- With Cache Components, code using `cookies()`, `headers()` or `connection()` must sit under Suspense.

## Do / Don't

| Do | Don't |
| --- | --- |
| `await Promise.all([getA(), getB()])` | `await getA(); await getB()` when independent |
| Read `cookies()` in a child under `<Suspense>` | Read `cookies()` at the top of a page or layout |

## Snippet

```tsx
// app/blog/page.tsx
import { Suspense } from 'react'
import { Posts } from '@/app/ui/posts' // client: use(posts)
import { getPosts, getAuthor } from '@/lib/data'

type Props = PageProps<'/blog'>

export default function Page({ searchParams }: Props) {
	return (
		<Suspense fallback={<p>Loading...</p>}>
			<Author searchParams={searchParams} />
			<Posts posts={getPosts()} />
		</Suspense>
	)
}

async function Author({ searchParams }: Pick<Props, 'searchParams'>) {
	const { by } = await searchParams
	const author = await getAuthor(String(by ?? ''))
	return <h2>{author.name}</h2>
}
```

## Gotchas

- A layout reading runtime data is not covered by its own `loading.tsx` and blocks navigation.
- `Promise.all` rejects on the first failure; use `Promise.allSettled` for optional data.
- React `cache()` results are not shared across separate `'use cache'` functions.

## Sources

- [Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Caching](https://nextjs.org/docs/app/getting-started/caching)
- [connection](https://nextjs.org/docs/app/api-reference/functions/connection)
