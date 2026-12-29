import { notFoundResponse, textResponse } from '@/lib/responses'
import { isSetupFile, readSetupFile, setupFiles } from '@/lib/setup-files'

// Internal target of the `/assets/<file>` rewrite in next.config.ts.
export function generateStaticParams(): {
	file: string
}[] {
	return Object.keys(setupFiles).map((file) => ({
		file,
	}))
}

export async function GET(_request: Request, { params }: RouteContext<'/md/files/[file]'>): Promise<Response> {
	const { file } = await params
	return isSetupFile(file) ? textResponse(readSetupFile(file), 'plain') : notFoundResponse()
}
