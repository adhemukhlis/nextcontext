import 'server-only'
import type { Payment } from '@/lib/payments'

export async function sendReceipt(payment: Payment): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 1500))
	if (payment.order === 'NO-MAIL') throw new Error('The mail server refused the message')
	console.info(`[mail] sent ${payment.id}`)
}
