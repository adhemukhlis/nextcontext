import 'server-only'

export type Payment = { id: string; order: string; amount: number }

const store = globalThis as typeof globalThis & { payments?: Map<string, Payment> }
store.payments ??= new Map()
const payments = store.payments

/** Returns false, and changes nothing, when a payment with this ID exists already. */
export async function savePayment(payment: Payment): Promise<boolean> {
	if (payments.has(payment.id)) return false
	payments.set(payment.id, payment)
	console.info(`[db] saved ${payment.id} ${payment.order} ${payment.amount}`)
	return true
}
