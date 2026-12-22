import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	typedRoutes: true,
	async redirects() {
		return [{ source: '/blog/:path*', destination: '/articles/:path*', permanent: true }]
	},
}

export default nextConfig
