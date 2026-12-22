import { notFound } from 'next/navigation'
import { lang } from 'next/root-params'
import { isLocale } from '@/lib/locales'

const dictionaries = {
	en: { welcome: 'Welcome to our shop', about: 'About us', text: 'We build furniture in Bandung.' },
	id: { welcome: 'Selamat datang di toko kami', about: 'Tentang kami', text: 'Kami membuat furnitur di Bandung.' },
}

export async function getI18n() {
	const locale = await lang()
	if (!isLocale(locale)) notFound()
	return { locale, t: dictionaries[locale] }
}
