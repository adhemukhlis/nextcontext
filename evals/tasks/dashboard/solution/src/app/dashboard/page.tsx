import { connection } from 'next/server'
import { Suspense } from 'react'
import { getSales, getStock, getVisitors } from '@/lib/metrics'

async function Figure({ label, load }: { label: string; load: () => Promise<number> }) {
	await connection()
	const value = await load().catch((error: unknown) => {
		console.error(label, error)
		return 'Unavailable'
	})
	return <p>{label}: {value}</p>
}

export default function DashboardPage() {
	return (
		<main>
			<h1>Dashboard</h1>
			{Object.entries({ Sales: getSales, Visitors: getVisitors, Stock: getStock }).map(([label, load]) => (
				<Suspense key={label} fallback={<p>{label}: …</p>}>
					<Figure label={label} load={load} />
				</Suspense>
			))}
		</main>
	)
}
