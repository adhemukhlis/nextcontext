import { cacheLife, cacheTag } from 'next/cache'
import { findProduct, listProducts } from '@/lib/products'
export async function getProducts() { 'use cache'; cacheLife('max'); cacheTag('products'); return listProducts() }
export async function getProduct(slug: string) { 'use cache'; cacheLife('max'); cacheTag('products'); return findProduct(slug) }
