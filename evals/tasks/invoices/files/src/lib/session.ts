import 'server-only'
import { cookies } from 'next/headers'

const sessions = new Map([
	['s-ana', 'ana'],
	['s-budi', 'budi'],
])

/** The ID of the signed-in user, if any. */
export async function getUserId(): Promise<string | undefined> {
	return sessions.get((await cookies()).get('session')?.value ?? '')
}
