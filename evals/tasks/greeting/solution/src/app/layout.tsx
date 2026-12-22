import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { type ReactNode, Suspense } from 'react'
import { findName } from '@/lib/users'

export const metadata: Metadata = { title: 'Shop' }

async function Greeting() {
	const session = (await cookies()).get('session')?.value
	const name = session && (await findName(session))
	return name ? <span>Hi, {name}</span> : <Link href="/login">Sign in</Link>
}

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body>
				<header>
					<Suspense>
						<Greeting />
					</Suspense>
				</header>
				{children}
			</body>
		</html>
	)
}
