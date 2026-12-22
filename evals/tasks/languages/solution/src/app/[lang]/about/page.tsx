import type { Metadata } from 'next'
import { getI18n } from '@/lib/i18n'
import { languages } from '@/lib/locales'

export const metadata: Metadata = { alternates: { languages: languages('/about') } }

export default async function AboutPage() {
	const { t } = await getI18n()
	return (
		<main>
			<h1>{t.about}</h1>
			<p>{t.text}</p>
		</main>
	)
}
