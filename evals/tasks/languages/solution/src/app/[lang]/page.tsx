import type { Metadata } from 'next'
import Link from 'next/link'
import { getI18n } from '@/lib/i18n'
import { languages } from '@/lib/locales'

export const metadata: Metadata = { alternates: { languages: languages('') } }

export default async function HomePage() {
	const { locale, t } = await getI18n()
	return (
		<main>
			<h1>{t.welcome}</h1>
			<Link href={`/${locale}/about`}>{t.about}</Link>
		</main>
	)
}
