import { revalidateTag } from 'next/cache'
import { setPrice } from '@/lib/products'
export async function PATCH(request: Request, { params }: RouteContext<'/api/products/[slug]'>) {
	if (request.headers.get('authorization') !== `Bearer ${process.env.CATALOG_TOKEN}`) return new Response(null, { status: 401 })
	const body = await request.json().catch(() => null)
	if (typeof body?.price !== 'number' || body.price < 0) return new Response(null, { status: 400 })
	if (!(await setPrice((await params).slug, body.price))) return new Response(null, { status: 404 })
	revalidateTag('products', { expire: 0 })
	return new Response(null, { status: 204 })
}
