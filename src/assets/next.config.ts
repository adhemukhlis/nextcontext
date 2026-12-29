import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	agentRules: false,
	cacheComponents: true,
	partialPrefetching: true,
	compiler: {
		...(process.env.NODE_ENV === 'production'
			? {
					removeConsole: {
						exclude: [
							'error',
							'warn',
							'info',
							'table',
						],
					},
				}
			: {}),
	},
	output: process.env.VERCEL ? undefined : 'standalone',
	poweredByHeader: false,
	productionBrowserSourceMaps: false,
	reactCompiler: true,
	reactStrictMode: false,
	trailingSlash: false,
	typedRoutes: true,
	typescript: {
		ignoreBuildErrors: true,
		tsconfigPath: 'tsconfig.json',
	},
}

export default nextConfig
