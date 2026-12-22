---

title: Data Fetching
description: Fetch in Server Components near where data is used, run requests in parallel, and stream with Suspense
order: 1
updated: 2026-12-22
---

Decides where and in what order data is fetched and streamed.

## Rules

- Fetch in the Server Component that renders the data; identical `fetch` calls are memoized.
- Start independent requests first, then await them together with **Promise.all**.
- Wrap DB or ORM helpers in React `cache()` to share one result per request.
- Put `<Suspense>` close to slow reads; treat `loading.tsx` as a page-wide fallback.
- To stream into a Client Component, pass the promise and read it with `use()`.
- Await `params`, `searchParams`, `cookies()`, `headers()` and `connection()` in a child inside `<Suspense>`.

## Do / Don't

| Do | Don't |
| --- | --- |
| `await Promise.all([getA(), getB()])` | `await getA(); await getB()` when independent |
| Read `cookies()` in a child under `<Suspense>` | Read `cookies()` at the top of a page or layout |
| Fetch initial data on the server | SWR, TanStack Query or `useEffect` for initial data |

## Snippet

```tsx
// app/blog/page.tsx
import * as v from 'valibot'
import { Suspense } from 'react'
import { Posts } from '@/components/posts' // client: use(posts)
import { getPosts, getAuthor } from '@/lib/data'

type Props = PageProps<'/blog'>
const Query = v.object({ by: v.fallback(v.string(), 'team') })

export default function Page({ searchParams }: Props) {
	return (
		<Suspense fallback={<p>Loading...</p>}>
			<Author searchParams={searchParams} />
			<Posts posts={getPosts()} />
		</Suspense>
	)
}

async function Author({ searchParams }: Pick<Props, 'searchParams'>) {
	const { by } = v.parse(Query, await searchParams)
	const author = await getAuthor(by)
	return <h2>{author.name}</h2>
}
```

## Gotchas

- `loading.tsx` does not cover runtime reads in its own layout.
- `Promise.all` rejects on the first failure; use `Promise.allSettled` for optional data.
- React `cache()` results are not shared across separate `'use cache'` functions.

## Sources

- [Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Caching](https://nextjs.org/docs/app/getting-started/caching)
- [connection](https://nextjs.org/docs/app/api-reference/functions/connection)
