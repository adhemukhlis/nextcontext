import { llmsFull } from '@/lib/content'
import { textResponse } from '@/lib/responses'

export function GET(): Response {
	return textResponse(llmsFull(), 'plain')
}
