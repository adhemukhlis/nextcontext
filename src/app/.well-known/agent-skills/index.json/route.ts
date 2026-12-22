import { textResponse } from '@/lib/responses'
import { skillIndex } from '@/lib/skill'

export function GET(): Response {
	return textResponse(skillIndex(), 'json')
}
