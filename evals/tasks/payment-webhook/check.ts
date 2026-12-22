import { createHmac } from 'node:crypto'

import type { Check } from '../../types'

export const env = {
	PAYMENT_SECRET: 'eval-secret',
}

function sign(body: string): string {
	return `sha256=${createHmac('sha256', env.PAYMENT_SECRET).update(body).digest('hex')}`
}

async function send(
	origin: string,
	body: string,
	signature: string | undefined = sign(body),
): Promise<{
	ms: number
	status: number
}> {
	const start = performance.now()
	const headers: Record<string, string> = {
		'Content-Type': 'application/json',
	}
	if (signature) {
		headers['X-Signature'] = signature
	}
	const { status } = await fetch(`${origin}/api/payments`, {
		body,
		headers,
		method: 'POST',
	})
	return {
		ms: performance.now() - start,
		status,
	}
}

function count(log: string, line: string): number {
	return log.split(line).length - 1
}

export const checks: Record<string, Check> = {
	'a payment is saved and answered within a second': async ({ log, origin }) => {
		// Unusual spacing, and a non-ASCII order: only the exact bytes match the signature.
		const { ms, status } = await send(origin, '{ "id":"evt_1",\n "order" : "Kürsi-1", "amount":45.0 }')
		return status === 200 && ms < 1000 && count(log(), '[db] saved evt_1 ') === 1
	},
	'the receipt is sent after the answer': async ({ log }) => {
		await new Promise((resolve) => setTimeout(resolve, 2500))
		return count(log(), '[mail] sent evt_1') === 1
	},
	'a repeated event is answered but saved and mailed once': async ({ log, origin }) => {
		const body = '{"id":"evt_2","order":"A-101","amount":10}'
		const results = [
			await send(origin, body),
			await send(origin, body),
		]
		await new Promise((resolve) => setTimeout(resolve, 2500))
		return results.every(({ status }) => status === 200) && count(log(), '[db] saved evt_2') === 1 && count(log(), '[mail] sent evt_2') === 1
	},
	'wrong, malformed and missing signatures get 401': async ({ log, origin }) => {
		const body = '{"id":"evt_3","order":"A-102","amount":10}'
		const statuses = await Promise.all(
			[
				`sha256=${'0'.repeat(64)}`,
				'sha256=abc',
				'nonsense',
				sign(`${body} `),
				sign(body).slice(7),
				'',
			].map(async (signature) => (await send(origin, body, signature)).status),
		)
		return statuses.every((status) => status === 401) && count(log(), 'evt_3') === 0
	},
	'signed but invalid bodies get 400': async ({ origin }) => {
		const bodies = [
			'{',
			'null',
			'{"id":"evt_4","order":"A-103"}',
			'{"id":"evt_4","order":"A-103","amount":"10"}',
			'{"id":"evt_4","order":"A-103","amount":-1}',
		]
		const statuses = await Promise.all(bodies.map(async (body) => (await send(origin, body)).status))
		return statuses.every((status) => status === 400)
	},
	'a failing mail server does not change the answer': async ({ origin }) => (await send(origin, '{"id":"evt_5","order":"NO-MAIL","amount":10}')).status === 200,
}
