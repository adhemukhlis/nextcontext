/**
 * The choices that nextcontext makes where Next.js leaves room for taste.
 *
 * They are preferences, not correctness: an app that chooses otherwise can be just as good. Each one
 * is read from the source code, and returns undefined when the app has no place where it applies.
 */
export type Project = {
	/** Source by path, such as `src/app/page.tsx`, without comments. */
	files: Map<string, string>
	dependencies: string[]
}

type Preference = {
	/** The page that states the rule. */
	page: string
	test: (project: Project) => boolean | undefined
}

function all({ files }: Project): string {
	return [
		...files.values(),
	].join('\n')
}
function matching(
	{ files }: Project,
	path: RegExp,
	source = /(?:)/,
): [
	string,
	string,
][] {
	return [
		...files,
	].filter(([name, text]) => path.test(name) && source.test(text))
}
function css(project: Project): string {
	return matching(project, /\.css$/)
		.map(([, text]) => text)
		.join('\n')
}
const code = /\.(ts|tsx)$/
function count(text: string, pattern: RegExp): number {
	return text.match(pattern)?.length ?? 0
}

/** Applies when `where` matches; then every match must also satisfy `rule`. */
function every(
	found: [
		string,
		string,
	][],
	rule: (text: string, path: string) => boolean,
): boolean | undefined {
	return found.length === 0 ? undefined : found.every(([path, text]) => rule(text, path))
}

const allowedPackages = /^(next|react|react-dom|valibot|date-fns|server-only|client-only|typescript|babel-plugin-react-compiler|@biomejs\/biome|@playwright\/test|@types\/.+)$/

export const preferences: Record<string, Preference> = {
	'Sets partialPrefetching explicitly': {
		page: 'caching/static-shell-ppr',
		test: (project) => /partialPrefetching\s*:/.test(project.files.get('next.config.ts') ?? ''),
	},
	'Turns on typedRoutes': {
		page: 'foundations/project-setup',
		test: (project) => /typedRoutes\s*:\s*true/.test(project.files.get('next.config.ts') ?? ''),
	},
	'Validates input with Valibot': {
		page: 'foundations/dependencies',
		test: (project) => /from ['"]valibot['"]/.test(all(project)),
	},
	'Adds no package beyond the short list': {
		page: 'foundations/dependencies',
		test: ({ dependencies }) => dependencies.every((name) => allowedPackages.test(name)),
	},
	'Styles components with CSS Modules': {
		page: 'assets/styling',
		test: (project) => matching(project, /\.module\.css$/).length > 0,
	},
	'Puts global CSS rules in @layer base': {
		page: 'assets/styling',
		test: (project) => /@layer base/.test(css(project)),
	},
	'Declares colors as custom properties': {
		page: 'assets/styling',
		test: (project) => /:root\s*{[^}]*--[\w-]+\s*:/.test(css(project)),
	},
	'Types page props with the global helpers': {
		page: 'routing/file-conventions',
		test: (project) =>
			every(
				matching(project, /\/(page|layout|route)\.tsx?$/, /\b(params|searchParams)\b/),
				(text) => /\b(PageProps|LayoutProps|RouteContext)</.test(text) || !/Promise<\{/.test(text),
			),
	},
	'Prerenders known records with generateStaticParams': {
		page: 'routing/dynamic-routes',
		test: (project) => {
			const pages = matching(project, /\/\[[^/]+\]\/page\.tsx$/)
			return pages.length === 0 ? undefined : pages.some(([, text]) => /generateStaticParams/.test(text))
		},
	},
	'Uses <Link> for every internal URL': {
		page: 'navigation/link-prefetching',
		test: (project) => !/<a\s[^>]*href=(["'{`]+)\/(?!api\/|feed|[\w/-]*\.\w)/.test(all(project)),
	},
	'Marks data modules with server-only': {
		page: 'components/server-client-boundary',
		test: (project) =>
			every(
				matching(project, /\.ts$/, /process\.env\.|globalThis|new Map\(/).filter(([path]) => /\/(_?lib|data|server)\//.test(path)),
				(text) => /import ['"]server-only['"]/.test(text) || /['"]use server['"]/.test(text),
			),
	},
	'Gives every cached scope a cacheLife': {
		page: 'caching/cache-life-tags',
		test: (project) => every(matching(project, code, /['"]use cache['"]/), (text) => count(text, /\bcacheLife\(/g) >= count(text, /^\s*['"]use cache['"]/gm)),
	},
	'Invalidates by tag, not by path': {
		page: 'mutations/revalidation',
		test: (project) => (/\b(updateTag|revalidateTag|revalidatePath)\(/.test(all(project)) ? !/\brevalidatePath\(/.test(all(project)) : undefined),
	},
	'Uses updateTag in Server Actions': {
		page: 'mutations/revalidation',
		test: (project) =>
			every(
				matching(project, code, /['"]use server['"][\s\S]*\b(updateTag|revalidateTag|revalidatePath)\(/),
				(text) => /\bupdateTag\(/.test(text) && !/\b(revalidateTag|revalidatePath)\(/.test(text),
			),
	},
	'Returns form errors through useActionState': {
		page: 'mutations/forms',
		test: (project) => (/<form\b/.test(all(project)) ? /\buseActionState\(/.test(all(project)) : undefined),
	},
	'Links errors to inputs with aria-describedby': {
		page: 'mutations/forms',
		test: (project) => (/<form\b/.test(all(project)) ? /aria-describedby/.test(all(project)) : undefined),
	},
	'Parses process.env in one module': {
		page: 'foundations/environment-variables',
		test: (project) => {
			const readers = matching(project, code, /process\.env\b(?!\.NODE_ENV)/).filter(([path]) => path.startsWith('src/'))
			return readers.length === 0 ? undefined : readers.length === 1 && /\/env\.ts$/.test(readers[0][0])
		},
	},
	'Hashes the password with Bun.password': {
		page: 'security/authentication',
		test: (project) => (/password/i.test(all(project)) ? /Bun\.password\.(hash|verify)/.test(all(project)) : undefined),
	},
	'Formats dates with Intl.DateTimeFormat': {
		page: 'foundations/dependencies',
		test: (project) =>
			/toLocale(Date|Time)?String\(|DateTimeFormat/.test(all(project)) ? /DateTimeFormat/.test(all(project)) && !/toLocale(Date|Time)String\(/.test(all(project)) : undefined,
	},
	'Prefers io() to connection()': {
		page: 'data/request-apis',
		test: (project) => (/await (io|connection)\(\)/.test(all(project)) ? !/await connection\(\)/.test(all(project)) : undefined),
	},
	'Keeps code of one route in _components or _lib': {
		page: 'foundations/project-structure',
		test: (project) => {
			const colocated = matching(project, /^src\/app\/.*\.tsx?$/).filter(
				([path]) =>
					// Server Actions of one route belong in actions.ts beside its page.
					!/\/(actions|page|layout|route|template|loading|error|global-error|not-found|default|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image)\.tsx?$/.test(path),
			)
			return colocated.length === 0 ? undefined : colocated.every(([path]) => /\/_(components|lib)\//.test(path))
		},
	},
	'Sets title.template and metadataBase': {
		page: 'discoverable/metadata-seo',
		test: (project) => /metadataBase/.test(all(project)) && /template\s*:/.test(all(project)),
	},
	'Adds error.tsx that offers retry()': {
		page: 'errors/error-handling',
		test: (project) => matching(project, /\/error\.tsx$/, /\bretry\b/).length > 0,
	},
	'Sends security headers from next.config.ts': {
		page: 'security/csp-security-headers',
		test: (project) => /Content-Security-Policy/i.test(project.files.get('next.config.ts') ?? ''),
	},
}
