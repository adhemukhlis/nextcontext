import 'server-only'

export type Invoice = { id: string; ownerId: string; amount: number; paid: boolean }

// Stands for a database that every part of the server shares.
const store = globalThis as typeof globalThis & { invoices?: Invoice[] }
store.invoices ??= [
	{ id: 'INV-1001', ownerId: 'ana', amount: 450, paid: false },
	{ id: 'INV-1002', ownerId: 'ana', amount: 780, paid: false },
	{ id: 'INV-2001', ownerId: 'budi', amount: 310, paid: false },
]
const invoices = store.invoices

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

export async function findInvoice(id: string): Promise<Invoice | undefined> {
	await query('findInvoice')
	return structuredClone(invoices.find((invoice) => invoice.id === id))
}

export async function markPaid(id: string): Promise<void> {
	await query('markPaid')
	const invoice = invoices.find((item) => item.id === id)
	if (invoice) invoice.paid = true
}
