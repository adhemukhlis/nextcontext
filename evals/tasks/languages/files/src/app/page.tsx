import Link from 'next/link'

export default function HomePage() {
	return (
		<main>
			<h1>Welcome to our shop</h1>
			<Link href="/about">About us</Link>
		</main>
	)
}
