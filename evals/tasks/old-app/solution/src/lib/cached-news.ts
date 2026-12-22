import { cacheLife, cacheTag } from 'next/cache'
import { listNews } from '@/lib/news'

export async function getNews() {
	'use cache'
	cacheLife('hours')
	cacheTag('news')
	return listNews()
}
