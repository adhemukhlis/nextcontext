export type Context = {
	/** Origin of the running production build. */
	origin: string
	/** The HTML that a plain request gets, without comments. */
	html: (path: string, init?: RequestInit) => Promise<string>
	/** The visible text of that HTML, without scripts and tags. */
	text: (path: string, init?: RequestInit) => Promise<string>
	/** Milliseconds until each text is part of the response, in the order given. Infinity when it never is. */
	arrivals: (path: string, needles: (string | RegExp)[], init?: RequestInit) => Promise<number[]>
	/** Submits the first form of a page as a browser without JavaScript does; `as` sends it with other headers. */
	submit: (path: string, fields: Record<string, string>, init?: RequestInit, as?: RequestInit) => Promise<string>
	/** The static page or static shell that the build wrote for this exact path; empty when there is none. */
	shell: (path: string) => string
	/** What the server has logged so far. */
	log: () => string
	/** How many `[db]` lines the server has logged so far. */
	queries: () => number
	/** Legacy or experimental APIs found in the source. */
	forbidden: string[]
}

export type Check = (context: Context) => boolean | Promise<boolean>
