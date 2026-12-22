'use server'

import { updateTag } from 'next/cache'
import * as v from 'valibot'
import { addEntry } from '@/lib/entries'

const Input = v.object({
	name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(40)),
	message: v.pipe(v.string(), v.trim(), v.minLength(10), v.maxLength(200)),
})

export type State = { errors: { name?: string; message?: string }; values: { name: string; message: string } }

export async function sign(_: State, formData: FormData): Promise<State> {
	const values = { name: String(formData.get('name') ?? ''), message: String(formData.get('message') ?? '') }
	const input = v.safeParse(Input, values)
	if (!input.success) {
		const { nested } = v.flatten<typeof Input>(input.issues)
		return {
			errors: {
				name: nested?.name && 'Enter a name of up to 40 characters',
				message: nested?.message && 'Write 10 to 200 characters',
			},
			values,
		}
	}
	await addEntry(input.output)
	updateTag('entries')
	return { errors: {}, values: { name: '', message: '' } }
}
