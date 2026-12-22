import { notFound } from 'next/navigation'
import { getProduct, getProducts } from '@/lib/catalog'
export async function generateStaticParams() { return (await getProducts()).map(({ slug }) => ({ slug })) }
export default async function Page({ params }: PageProps<'/products/[slug]'>) { const p = await getProduct((await params).slug); if (!p) notFound(); return <main><h1>{p.name}</h1><p>${p.price}</p></main> }
