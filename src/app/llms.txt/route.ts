import { llmsIndex } from '@/lib/content'
import { textResponse } from '@/lib/responses'

export function GET(): Response {
	return textResponse(llmsIndex(), 'plain')
}
