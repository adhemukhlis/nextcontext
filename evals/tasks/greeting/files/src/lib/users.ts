import 'server-only'

const sessions = new Map([
	['s-ana', 'Ana'],
	['s-budi', 'Budi'],
])

/** Slow: asks another service. */
export async function findName(sessionId: string): Promise<string | undefined> {
	await new Promise((resolve) => setTimeout(resolve, 800))
	return sessions.get(sessionId)
}
