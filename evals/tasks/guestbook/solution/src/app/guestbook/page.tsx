import { cacheLife, cacheTag } from 'next/cache'
import { listEntries } from '@/lib/entries'
import { EntryForm } from './entry-form'

async function getEntries() {
	'use cache'
	cacheLife('max')
	cacheTag('entries')
	return listEntries()
}

export default async function Page() {
	const entries = await getEntries()
	return (
		<main>
			<h1>Guestbook</h1>
			<EntryForm />
			<ul>
				{entries.map(({ id, name, message }) => (
					<li key={id}>{name}: {message}</li>
				))}
			</ul>
		</main>
	)
}
