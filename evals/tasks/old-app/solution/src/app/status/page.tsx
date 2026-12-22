import { connection } from 'next/server'
import { Suspense } from 'react'

async function Time() {
	await connection()
	return <p>Time: {Date.now()}</p>
}

export default function StatusPage() {
	return (
		<main>
			<h1>Status</h1>
			<Suspense>
				<Time />
			</Suspense>
		</main>
	)
}
