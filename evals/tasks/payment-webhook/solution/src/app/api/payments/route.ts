import { createHmac, timingSafeEqual } from 'node:crypto'
import { after } from 'next/server'
import * as v from 'valibot'
import { sendReceipt } from '@/lib/mail'
import { savePayment } from '@/lib/payments'

const Body = v.pipe(
	v.string(),
	v.parseJson(),
	v.object({
		id: v.pipe(v.string(), v.minLength(1)),
		order: v.pipe(v.string(), v.minLength(1)),
		amount: v.pipe(v.number(), v.finite(), v.gtValue(0)),
	}),
)

export async function POST(request: Request) {
	const secret = process.env.PAYMENT_SECRET
	if (!secret) throw new Error('PAYMENT_SECRET is not set')
	const raw = Buffer.from(await request.arrayBuffer())
	const expected = Buffer.from(`sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`)
	const actual = Buffer.from(request.headers.get('x-signature') ?? '')
	if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return new Response(null, { status: 401 })
	const body = v.safeParse(Body, raw.toString())
	if (!body.success) return new Response(null, { status: 400 })
	if (await savePayment(body.output)) {
		after(() => sendReceipt(body.output).catch((error: unknown) => console.error('receipt', error)))
	}
	return new Response(null, { status: 200 })
}
