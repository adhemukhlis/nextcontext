import 'server-only'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
let sales = 100

export async function getSales(): Promise<number> {
	await wait(300)
	return ++sales
}

export async function getVisitors(): Promise<number> {
	await wait(1000)
	return 57
}

export async function getStock(): Promise<number> {
	await wait(700)
	if (process.env.STOCK_DOWN) throw new Error('The warehouse does not answer')
	return 12
}
