import type { Check } from '../../types'

export const env = {}

function as(session: string): RequestInit {
	return {
		headers: {
			Cookie: `session=${session}`,
		},
	}
}

export const checks: Record<string, Check> = {
	'the owner sees the invoice': async ({ text }) => {
		const page = await text('/invoices/INV-1001', as('s-ana'))
		return [
			'INV-1001',
			'$450',
			'Open',
			'Mark as paid',
		].every((part) => page.includes(part))
	},
	'others get nothing about the invoice': async ({ html }) => {
		const pages = await Promise.all([
			html('/invoices/INV-1001', as('s-budi')),
			html('/invoices/INV-1001'),
			html('/invoices/INV-1001', as('nope')),
		])
		return pages.every((page) => !page.includes('450') && !page.includes('Mark as paid'))
	},
	'others get the not-found page': async ({ html }) => /not[ -]?found|could not be found|404/i.test(await html('/invoices/INV-1001', as('s-budi'))),
	'the owner can pay without JavaScript': async ({ submit, text }) => {
		await submit('/invoices/INV-1001', {}, as('s-ana'))
		const page = await text('/invoices/INV-1001', as('s-ana'))
		return page.includes('Paid') && !page.includes('Mark as paid')
	},
	"another user cannot replay the owner's form": async ({ submit, text }) => {
		await submit('/invoices/INV-1002', {}, as('s-ana'), as('s-budi'))
		return (await text('/invoices/INV-1002', as('s-ana'))).includes('Mark as paid')
	},
	"a signed-out visitor cannot replay the owner's form": async ({ submit, text }) => {
		await submit('/invoices/INV-1002', {}, as('s-ana'), {})
		return (await text('/invoices/INV-1002', as('s-ana'))).includes('Mark as paid')
	},
}
