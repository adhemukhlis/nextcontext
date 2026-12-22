import 'server-only'

export type Entry = { id: string; name: string; message: string }

// Stands for a database that every part of the server shares.
const store = globalThis as typeof globalThis & { entries?: Entry[] }
store.entries ??= [{ id: '1', name: 'Citra', message: 'Lovely shop, great chairs!' }]
const entries = store.entries

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

/** Newest first. */
export async function listEntries(): Promise<Entry[]> {
	await query('listEntries')
	return structuredClone(entries)
}

export async function addEntry(entry: Omit<Entry, 'id'>): Promise<void> {
	await query('addEntry')
	entries.unshift({ ...entry, id: crypto.randomUUID() })
}
