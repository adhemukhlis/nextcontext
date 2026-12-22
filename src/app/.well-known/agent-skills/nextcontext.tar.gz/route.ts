import { skillArchive } from '@/lib/skill'

export function GET(): Response {
	return new Response(skillArchive(), {
		headers: {
			'Content-Type': 'application/gzip',
		},
	})
}
