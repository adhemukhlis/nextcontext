import 'server-only'

export type News = { id: string; title: string }

// Stands for a database that every part of the server shares.
const store = globalThis as typeof globalThis & { edition?: number }

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

export async function listNews(): Promise<{ edition: number; news: News[] }> {
	await query('listNews')
	store.edition = (store.edition ?? 0) + 1
	return {
		edition: store.edition,
		news: [
			{ id: '1', title: 'New showroom' },
			{ id: '2', title: 'Spring sale' },
		],
	}
}
