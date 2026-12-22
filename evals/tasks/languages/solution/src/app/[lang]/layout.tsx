import type { Metadata } from 'next'
import { getI18n } from '@/lib/i18n'
import { locales } from '@/lib/locales'

export const metadata: Metadata = { metadataBase: new URL('https://shop.example'), title: 'Shop' }

export function generateStaticParams() {
	return locales.map((lang) => ({ lang }))
}

export default async function RootLayout({ children }: LayoutProps<'/[lang]'>) {
	return (
		<html lang={(await getI18n()).locale}>
			<body>{children}</body>
		</html>
	)
}
