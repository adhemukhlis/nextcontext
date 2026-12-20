const textTypes = {
	json: 'application/json; charset=utf-8',
	markdown: 'text/markdown; charset=utf-8',
	plain: 'text/plain; charset=utf-8',
} as const

export function textResponse(body: string, type: keyof typeof textTypes, canonical?: string): Response {
	const headers: Record<string, string> = {
		'Content-Type': textTypes[type],
	}
	if (canonical) {
		headers.Link = `<${canonical}>; rel="canonical"`
	}
	return new Response(body, {
		headers,
	})
}

export function notFoundResponse(): Response {
	return new Response('Not found\n', {
		headers: {
			'Content-Type': textTypes.plain,
		},
		status: 404,
	})
}
