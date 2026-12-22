import { getModule, llmsModule } from '@/lib/content'
import { notFoundResponse, textResponse } from '@/lib/responses'
import { modules } from '@/lib/site'

export function generateStaticParams(): {
	module: string
}[] {
	return modules.map((module) => ({
		module: module.slug,
	}))
}

export async function GET(_request: Request, { params }: RouteContext<'/[module]/llms.txt'>): Promise<Response> {
	const module = getModule((await params).module)
	return module ? textResponse(llmsModule(module), 'plain') : notFoundResponse()
}
