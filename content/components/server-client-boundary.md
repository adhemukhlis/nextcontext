---

title: Server/Client Boundary
description: Keep components on the server by default and add 'use client' only at the interactive leaves
order: 1
updated: 2026-12-26
---

Pages and layouts are Server Components. This page decides where `'use client'` goes and what crosses it.

## Rules

- Keep Server Components unless you need state, effects, event handlers or browser APIs.
- Put **'use client'** on the smallest interactive file; everything it imports joins the client bundle.
- Nest server UI in client UI via `children` or JSX props, never by importing it.
- Pass only serializable props with the fields needed; Server Functions are the only functions allowed.
- Add `import 'server-only'` to modules holding secrets or DB access; use `client-only` for `window` code.
- Wrap context providers in a client file and render them as deep as possible, around `{children}` only.
- Only `NEXT_PUBLIC_` env vars reach the browser; keep other secrets in server modules.

## Do / Don't

| Do | Don't |
| --- | --- |
| `'use client'` on `search.tsx` | `'use client'` on the whole layout |
| `<Modal><Cart /></Modal>` from a server page | `import Cart` inside `modal.tsx` |
| `<LikeButton likes={post.likes} />` | `<LikeButton post={post} />` with private fields |
| Wrap hook-using third-party widgets in your own client file | Render them directly on the server |

## Snippet

```tsx
// components/modal.tsx
'use client'
import { useState, type ReactNode } from 'react'

export function Modal({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(true)
	if (!open) return null
	return (
		<div role="dialog">
			<button type="button" onClick={() => setOpen(false)}>Close</button>
			{children}
		</div>
	)
}
```

## Gotchas

- Client Components also render on the server, so touch `window` only in effects or handlers.
- Passing a plain function like `onClick` from server to client throws.
- Static members like `Menu.Item` are `undefined` across the boundary; export pieces by name.
- Every prop is serialized into the page's RSC payload; treat it as public.

## Sources

- [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [The Server and Client Boundary](https://nextjs.org/docs/app/guides/server-and-client-boundary)
