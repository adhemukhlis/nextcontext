export type Task = {
	task: string
	/** Page paths without the leading slash, most useful first. At most four, so an agent loads little. */
	pages: readonly string[]
}

/**
 * What an agent wants to do, and the pages to read for it. Feeds llms.txt, index.json and the skill.
 * `check:content` fails when a page is missing from this list or a path has no page.
 */
export const tasks: readonly Task[] = [
	{
		pages: [
			'foundations/project-setup',
			'foundations/project-structure',
			'discoverable/metadata-seo',
			'security/csp-security-headers',
		],
		task: 'Build a whole site or app, also from an existing scaffold; add the tasks below for its features',
	},
	{
		pages: [
			'foundations/project-setup',
			'foundations/project-structure',
			'foundations/code-style',
			'foundations/environment-variables',
		],
		task: 'Start a project or decide where files go',
	},
	{
		pages: [
			'foundations/mental-model',
			'caching/static-shell-ppr',
		],
		task: 'Decide what is static and what is dynamic',
	},
	{
		pages: [
			'foundations/dependencies',
		],
		task: 'Add or replace a package',
	},
	{
		pages: [
			'routing/file-conventions',
			'routing/dynamic-routes',
		],
		task: 'Add a page, layout, loading state or 404',
	},
	{
		pages: [
			'routing/parallel-intercepting-routes',
		],
		task: 'Open a modal with its own URL, or show independent panes',
	},
	{
		pages: [
			'guides/multilingual-site',
			'routing/internationalization',
		],
		task: 'Support several languages',
	},
	{
		pages: [
			'navigation/link-prefetching',
			'navigation/instant-navigation',
		],
		task: 'Link pages, or fix a slow navigation',
	},
	{
		pages: [
			'navigation/redirects',
			'endpoints/proxy',
		],
		task: 'Redirect, rewrite or move a URL',
	},
	{
		pages: [
			'data/request-apis',
			'navigation/navigation-hooks',
			'guides/cached-listing',
		],
		task: 'Keep search, filters, tabs or pagination in the URL',
	},
	{
		pages: [
			'navigation/view-transitions-ui-state',
		],
		task: 'Animate a navigation, or keep or reset state between pages',
	},
	{
		pages: [
			'components/server-client-boundary',
			'components/interactivity',
		],
		task: 'Add interactive UI',
	},
	{
		pages: [
			'components/interactivity',
			'quality/debugging-devtools',
		],
		task: 'Fix a hydration mismatch or a flash on load',
	},
	{
		pages: [
			'data/data-fetching',
			'data/streaming-suspense',
			'security/data-access-layer',
		],
		task: 'Load data and show it',
	},
	{
		pages: [
			'data/request-apis',
			'data/streaming-suspense',
		],
		task: 'Read cookies, headers or searchParams',
	},
	{
		pages: [
			'caching/caching-cache-components',
			'caching/cache-life-tags',
			'guides/cached-listing',
		],
		task: 'Cache data, or build a list with detail pages',
	},
	{
		pages: [
			'caching/keeping-pages-static',
			'caching/static-shell-ppr',
			'data/request-apis',
		],
		task: 'Fix a route that is dynamic but should be static',
	},
	{
		pages: [
			'caching/private-remote-caches',
			'operate/self-hosting-docker',
		],
		task: 'Share a cache between instances',
	},
	{
		pages: [
			'guides/docker-cdn',
			'caching/cdn-caching',
		],
		task: 'Put a CDN in front',
	},
	{
		pages: [
			'guides/form-server-action',
			'mutations/forms',
			'mutations/server-actions',
		],
		task: 'Build a form, or write data',
	},
	{
		pages: [
			'mutations/revalidation',
			'caching/cache-life-tags',
		],
		task: 'Fix stale data after a write',
	},
	{
		pages: [
			'mutations/after',
		],
		task: 'Send email, log or call a service after the response',
	},
	{
		pages: [
			'errors/error-handling',
		],
		task: 'Handle errors and missing data',
	},
	{
		pages: [
			'security/authentication',
			'guides/sessions-passwords',
			'guides/sign-in-pages',
		],
		task: 'Add accounts with email and password',
	},
	{
		pages: [
			'guides/google-sign-in',
			'security/authentication',
		],
		task: 'Sign in with Google or another OAuth provider',
	},
	{
		pages: [
			'guides/one-time-codes',
			'guides/passkeys',
		],
		task: 'Add a second factor or passkeys',
	},
	{
		pages: [
			'security/data-access-layer',
			'security/authentication',
		],
		task: 'Protect a page or restrict who can read or change data',
	},
	{
		pages: [
			'security/csp-security-headers',
		],
		task: 'Set a Content Security Policy and security headers',
	},
	{
		pages: [
			'endpoints/route-handlers',
			'mutations/revalidation',
		],
		task: 'Receive a webhook, or expose a JSON API or feed',
	},
	{
		pages: [
			'endpoints/backend-for-frontend',
			'data/data-fetching',
		],
		task: 'Call or forward to another backend, or run a slow job',
	},
	{
		pages: [
			'discoverable/metadata-seo',
			'discoverable/sitemap-robots-og',
		],
		task: 'Improve SEO and link previews',
	},
	{
		pages: [
			'discoverable/llms-txt-markdown',
		],
		task: 'Serve content to AI agents',
	},
	{
		pages: [
			'assets/styling',
			'assets/css-reset',
		],
		task: 'Style components or set up the global CSS',
	},
	{
		pages: [
			'assets/images-fonts-scripts',
		],
		task: 'Add images, fonts or a third-party script',
	},
	{
		pages: [
			'assets/web-vitals-analytics',
		],
		task: 'Measure Web Vitals or page views',
	},
	{
		pages: [
			'operate/self-hosting-docker',
			'operate/deploying',
		],
		task: 'Deploy, build a Docker image, or run several instances',
	},
	{
		pages: [
			'operate/observability',
		],
		task: 'Report production errors and logs',
	},
	{
		pages: [
			'operate/production-checklist',
		],
		task: 'Check an app before launch',
	},
	{
		pages: [
			'quality/testing',
		],
		task: 'Write tests',
	},
	{
		pages: [
			'quality/debugging-devtools',
		],
		task: 'Debug a build error or a slow page',
	},
	{
		pages: [
			'quality/coding-agents',
		],
		task: 'Set up AGENTS.md, a skill or the MCP server for coding agents',
	},
]
