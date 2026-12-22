'use client'

import { useActionState } from 'react'
import { sign } from './actions'

export function EntryForm() {
	const [{ errors, values }, action, pending] = useActionState(sign, { errors: {}, values: { name: '', message: '' } })
	return (
		<form action={action}>
			<label>
				Name <input name="name" defaultValue={values.name} />
			</label>
			{errors.name && <p role="alert">{errors.name}</p>}
			<label>
				Message <textarea name="message" defaultValue={values.message} />
			</label>
			{errors.message && <p role="alert">{errors.message}</p>}
			<button type="submit" disabled={pending}>Sign</button>
		</form>
	)
}
