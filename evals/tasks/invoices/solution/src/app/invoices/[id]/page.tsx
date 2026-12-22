import { refresh } from 'next/cache'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { findInvoice, markPaid } from '@/lib/invoices'
import { getUserId } from '@/lib/session'

async function getOwnInvoice(id: string) {
	const userId = await getUserId()
	const invoice = userId ? await findInvoice(id) : undefined
	return invoice?.ownerId === userId ? invoice : undefined
}

async function pay(formData: FormData) {
	'use server'
	const invoice = await getOwnInvoice(String(formData.get('id')))
	if (!invoice) notFound()
	await markPaid(invoice.id)
	refresh()
}

async function Details({ params }: PageProps<'/invoices/[id]'>) {
	const invoice = await getOwnInvoice((await params).id)
	if (!invoice) notFound()
	return (
		<main>
			<h1>{invoice.id}</h1>
			<p>${invoice.amount}</p>
			<p>{invoice.paid ? 'Paid' : 'Open'}</p>
			{!invoice.paid && (
				<form action={pay}>
					<input type="hidden" name="id" value={invoice.id} />
					<button type="submit">Mark as paid</button>
				</form>
			)}
		</main>
	)
}

export default function Page(props: PageProps<'/invoices/[id]'>) {
	return (
		<Suspense>
			<Details {...props} />
		</Suspense>
	)
}
