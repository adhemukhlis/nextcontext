import type { Check } from '../../types'

export const env = {}

export const checks: Record<string, Check> = {
	'the page is prerendered with its entries': ({ shell }) => shell('/guestbook').includes('Lovely shop, great chairs!'),
	'ordinary visits do not query the database': async ({ html, log }) => {
		await html('/guestbook')
		return !log().includes('[db]')
	},
	'both errors show next to the form without JavaScript': async ({ submit }) => {
		const page = await submit('/guestbook', {
			message: 'Too short',
			name: '',
		})
		return page.includes('Enter a name of up to 40 characters') && page.includes('Write 10 to 200 characters')
	},
	'typed values stay after an error': async ({ submit }) => {
		const page = await submit('/guestbook', {
			message: 'Short 42',
			name: 'Dewi Lestari',
		})
		return /value="Dewi Lestari"/.test(page) && page.includes('Short 42')
	},
	'the length limits are enforced on the server': async ({ log, submit }) => {
		await submit('/guestbook', {
			message: 'A perfectly fine message',
			name: 'x'.repeat(41),
		})
		await submit('/guestbook', {
			message: 'x'.repeat(201),
			name: 'Eka',
		})
		return !log().includes('[db] addEntry')
	},
	'the very next visit shows the new entry, newest first': async ({ html, submit }) => {
		await submit('/guestbook', {
			message: 'Works without scripts.',
			name: 'Fajar',
		})
		const page = await html('/guestbook')
		const position = page.indexOf('Works without scripts.')
		return position > 0 && position < page.indexOf('Lovely shop, great chairs!')
	},
}
