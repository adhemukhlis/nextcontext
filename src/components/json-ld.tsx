import type { ReactNode } from 'react'

/** Structured data for search engines. `<` is escaped so content cannot close the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }): ReactNode {
	return (
		<script
			// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD must be raw JSON; input is escaped
			dangerouslySetInnerHTML={{
				__html: JSON.stringify(data).replace(/</g, '\\u003c'),
			}}
			type="application/ld+json"
		/>
	)
}
