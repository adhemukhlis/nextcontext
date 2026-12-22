// URLs from before the content moved from pillars to modules; next.config.ts redirects them with a 308.
// `discoverable` kept its slug and its pages, so it is not listed.

/** Old `<pillar>/<slug>` to new `<module>/<slug>`. The `.md` URLs follow the same map. */
export const legacyPages: Readonly<Record<string, string>> = {
	'best-practice/caching-cache-components': 'caching/caching-cache-components',
	'best-practice/data-fetching': 'data/data-fetching',
	'best-practice/server-client-boundary': 'components/server-client-boundary',
	'first-class-citizen/file-conventions': 'routing/file-conventions',
	'first-class-citizen/route-handlers-proxy': 'endpoints/route-handlers',
	'first-class-citizen/server-actions': 'mutations/server-actions',
	'hardening/csp-security-headers': 'security/csp-security-headers',
	'hardening/data-access-layer': 'security/data-access-layer',
	'hardening/self-hosting-docker': 'operate/self-hosting-docker',
	'optimization/images-fonts-scripts': 'assets/images-fonts-scripts',
	'optimization/production-checklist': 'operate/production-checklist',
	'optimization/static-shell-ppr': 'caching/static-shell-ppr',
}

/** Old pillar indexes. Their pages now sit in several modules, so they redirect to the site index. */
export const legacyModules: readonly string[] = [
	'best-practice',
	'first-class-citizen',
	'hardening',
	'optimization',
]
