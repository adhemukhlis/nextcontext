import Link from 'next/link'
import { getProducts } from '@/lib/catalog'
export default async function Page() { return <ul>{(await getProducts()).map((p) => <li key={p.slug}><Link href={`/products/${p.slug}`}>{p.name}</Link> ${p.price}</li>)}</ul> }
