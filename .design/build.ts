/**
 * Draws every SVG from `src/styles/tokens.css`: the figures of this document, and those of the site in `public/figures` and `src/app/icon.svg`.
 * It fails when a color misses its contrast target.
 * Run: bun .design/build.ts
 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

type Point = readonly [
	x: number,
	y: number,
]
/** x runs along the front plane, y points down, z points away from the reader. */
type Point3 = readonly [
	x: number,
	y: number,
	z: number,
]
/** A flat surface: `u` and `v` are its axes in space. */
type Plane = {
	name: 'front' | 'floor'
	origin: Point3
	u: Point3
	v: Point3
}
type Rect = {
	left: number
	top: number
	width: number
	height: number
	radius: number
}
type Weight = 'hair' | 'line' | 'key'
type SolidOptions = {
	weight?: Weight
}

const root = import.meta.dir
const css = await Bun.file(join(root, '../src/styles/tokens.css')).text()

// ── Tokens and contrast ──────────────────────────────────────────────────────

type Mode = 'light' | 'dark'
const blocks = css.split('@media')
const names = [
	'bg',
	'fg',
	'muted',
	'line',
	'border',
	'code-bg',
] as const
type Name = (typeof names)[number]

function lightness(mode: Mode, name: Name): number {
	const block = blocks[mode === 'light' ? 0 : 1] ?? ''
	const value = new RegExp(`--${name}: oklch\\(([\\d.]+)% 0 0\\)`).exec(block)?.[1]
	if (!value) {
		throw new Error(`tokens.css: --${name} is missing or not a neutral OKLCH color (${mode})`)
	}
	return Number(value)
}

/** WCAG contrast. For a neutral OKLCH color, relative luminance is the cube of the lightness. */
function contrast(first: number, second: number): number {
	const [high = 0, low = 0] = [
		(first / 100) ** 3,
		(second / 100) ** 3,
	].sort((a, b) => b - a)
	return (high + 0.05) / (low + 0.05)
}

const targets: readonly (readonly [
	Name,
	Name,
	number,
])[] = [
	[
		'fg',
		'bg',
		7,
	],
	[
		'fg',
		'code-bg',
		7,
	],
	[
		'muted',
		'bg',
		7,
	],
	[
		'muted',
		'code-bg',
		4.5,
	],
	[
		'line',
		'bg',
		3,
	],
]

for (const mode of [
	'light',
	'dark',
] as const) {
	for (const [ink, paper, target] of targets) {
		const ratio = contrast(lightness(mode, ink), lightness(mode, paper))
		if (ratio < target) {
			throw new Error(`${mode}: --${ink} on --${paper} is ${ratio.toFixed(2)}:1, below ${target}:1`)
		}
	}
}

const style = `${css}
text{paint-order:stroke;stroke:none;stroke-width:4px;stroke-linejoin:round;font-family:'DM Mono',ui-monospace,Menlo,Consolas,monospace;font-size:13px;fill:var(--muted)}
.strong{fill:var(--fg);font-weight:500}
.halo{stroke:var(--bg)}
.code{font-family:'Cascadia Code',ui-monospace,Menlo,Consolas,monospace}
.hair,.line,.key{fill:none;stroke-width:var(--stroke);stroke-linecap:round;stroke-linejoin:round}
.hair{stroke:var(--border)}
.line{stroke:var(--line)}
.key{stroke:var(--fg);stroke-width:var(--stroke-key)}
.fill{fill:var(--bg)}
.line-ink{fill:var(--line)}
.key-ink{fill:var(--fg)}
.dash{stroke-dasharray:4 4}`
	.replaceAll(/\/\*.*?\*\//gs, '')
	.replaceAll(/\s+/g, ' ')
	.replaceAll(/ ?([{};:,]) ?/g, '$1')
	.trim()

// ── Projection: 2:1 dimetric, every axis at true length ──────────────────────

const cos = 2 / Math.sqrt(5)
const sin = 1 / Math.sqrt(5)

function project([x, y, z]: Point3): Point {
	return [
		(x + z) * cos,
		(x - z) * sin + y,
	]
}

function add(a: Point3, b: Point3, scale = 1): Point3 {
	return [
		a[0] + b[0] * scale,
		a[1] + b[1] * scale,
		a[2] + b[2] * scale,
	]
}

/**
 * Moves a point to the nearest one that lands on whole pixels across, and on half pixels down. The slope stays exactly 2:1,
 * and every vertical edge covers whole pixels, so it is not smeared over two of them.
 */
function snap([x, y, z]: Point3): Point3 {
	return [
		Math.round(x * cos) / cos,
		Math.round(y),
		Math.round(z * cos) / cos,
	]
}

/** A 1px line is sharp when its center is between two pixel borders, a 2px line when it is on one. `place` adds the half pixel for 1px. */
function projectFor(classes: string, point: Point3): Point {
	const [x, y] = project(point)
	return [
		classes.includes('key') ? x + 0.5 : x,
		y,
	]
}

function front(x: number, y: number, z: number): Plane {
	return {
		name: 'front',
		origin: [
			x,
			y,
			z,
		],
		u: [
			1,
			0,
			0,
		],
		v: [
			0,
			1,
			0,
		],
	}
}

function floor(x: number, y: number, z: number): Plane {
	return {
		name: 'floor',
		origin: [
			x,
			y,
			z,
		],
		u: [
			1,
			0,
			0,
		],
		v: [
			0,
			0,
			1,
		],
	}
}

function onPlane({ origin, u, v }: Plane, [a, b]: Point): Point3 {
	return add(add(origin, u, a), v, b)
}

// ── Shapes, in the coordinates of a plane ────────────────────────────────────

function rect(width: number, height: number, radius: number, left = 0, top = 0): Rect {
	return {
		height,
		left,
		radius: Math.min(radius, width / 2, height / 2),
		top,
		width,
	}
}

function circle(x: number, y: number, radius: number): Rect {
	return rect(radius * 2, radius * 2, radius, x - radius, y - radius)
}

/** On the floor, a round corner is what reaches farthest to the side. This radius puts that point, and the edge below it, on a whole pixel. */
function snapRadius(radius: number): number {
	const reach = 2 * cos * (1 - Math.SQRT1_2)
	return Math.max(1, Math.round(radius * reach)) / reach
}

/** The same rectangle with its edges on the pixel grid, at the origin of its own plane. */
function snapRect(
	plane: Plane,
	shape: Rect,
): [
	Plane,
	Rect,
] {
	const { height, left, radius, top, width } = shape
	const origin = snap(
		onPlane(plane, [
			left,
			top,
		]),
	)
	const [right, bottom] = [
		snap(
			onPlane(plane, [
				left + width,
				top,
			]),
		),
		snap(
			onPlane(plane, [
				left,
				top + height,
			]),
		),
	]
	function length(point: Point3): number {
		return Math.hypot(point[0] - origin[0], point[1] - origin[1], point[2] - origin[2])
	}
	return [
		{
			...plane,
			origin,
		},
		rect(length(right), length(bottom), plane.name === 'floor' && radius < Math.min(width, height) / 2 ? snapRadius(radius) : radius),
	]
}

/** The point of the outline that is farthest in a direction. */
function farthest({ height, left, radius, top, width }: Rect, [a, b]: Point): Point {
	const size = Math.hypot(a, b)
	return [
		(a > 0 ? left + width - radius : left + radius) + (a / size) * radius,
		(b > 0 ? top + height - radius : top + radius) + (b / size) * radius,
	]
}

function outline(shape: Rect): Point[] {
	return Array.from(
		{
			length: 64,
		},
		(_, index) => {
			const angle = ((index + 0.5) / 32) * Math.PI
			return farthest(shape, [
				Math.cos(angle),
				Math.sin(angle),
			])
		},
	)
}

/** Convex hull (monotone chain): the area of a solid swept from its front face to its back face. */
function hull(points: readonly Point[]): Point[] {
	const sorted = [
		...points,
	].sort((a, b) => a[0] - b[0] || a[1] - b[1])
	function half(list: readonly Point[]): Point[] {
		const chain: Point[] = []
		for (const point of list) {
			for (let a = chain.at(-2), b = chain.at(-1); a && b; a = chain.at(-2), b = chain.at(-1)) {
				if ((b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) > 0.001) {
					break
				}
				chain.pop()
			}
			chain.push(point)
		}
		return chain.slice(0, -1)
	}
	return [
		...half(sorted),
		...half(sorted.toReversed()),
	]
}

function format(value: number): string {
	return String(Number(value.toFixed(3)))
}

function pair([x, y]: Point): string {
	return `${format(x)} ${format(y)}`
}

// ── Drawing ──────────────────────────────────────────────────────────────────

/**
 * Draws with `<rect transform>` and `<line>`, not with `<path>`: Chrome on a GPU gives a path four samples per pixel, which
 * makes slopes jagged, and computes the exact coverage of a rounded rectangle and a line.
 */
class Drawing {
	readonly #parts: string[] = []
	readonly #bounds = {
		bottom: Number.NEGATIVE_INFINITY,
		left: Number.POSITIVE_INFINITY,
		right: Number.NEGATIVE_INFINITY,
		top: Number.POSITIVE_INFINITY,
	}

	#track(points: readonly Point[]): void {
		for (const [x, y] of points) {
			this.#bounds.left = Math.min(this.#bounds.left, x)
			this.#bounds.right = Math.max(this.#bounds.right, x)
			this.#bounds.top = Math.min(this.#bounds.top, y)
			this.#bounds.bottom = Math.max(this.#bounds.bottom, y)
		}
	}

	/** The face is a transformed `<rect>`. Its outline is drawn on the screen, so that it has one width all around. */
	#rect(classes: string, plane: Plane, shape: Rect): void {
		this.#track(outline(shape).map((point) => project(onPlane(plane, point))))
		const { height, radius, width } = shape
		function at(u: number, v: number): Point {
			return projectFor(
				classes,
				onPlane(plane, [
					u,
					v,
				]),
			)
		}
		if (plane.name === 'floor' && Math.abs(radius * 2 - width) < 1 && Math.abs(width - height) < 1) {
			// A circle on the floor is an upright ellipse. As two fills it has many shades of gray; as a stroke it has five, and looks dotted.
			const [x, y] = at(width / 2, height / 2)
			const half = classes.includes('key') ? 1 : 0.5
			const across = (width / Math.SQRT2) * cos
			// The flat bottom covers whole pixels: `place` moves the drawing by half a pixel, which fits a 1px line.
			const grid = y + (half === 1 ? 0.5 : 0)
			const down = Math.round((width / Math.SQRT2) * sin + grid) - grid
			for (const [name, grow] of [
				[
					classes.includes('key') ? 'key-ink' : 'line-ink',
					half,
				],
				[
					'fill',
					-half,
				],
			] as const) {
				this.#parts.push(`<ellipse class="${name}" cx="${format(x)}" cy="${format(y)}" rx="${format(across + grow)}" ry="${format(down + grow)}"/>`)
			}
			return
		}
		if (/face|swatch/.test(classes)) {
			const matrix =
				plane.name === 'front'
					? [
							cos,
							sin,
							0,
							1,
						]
					: [
							cos,
							sin,
							cos,
							-sin,
						]
			this.#parts.push(
				`<rect class="${classes.includes('swatch') ? 'swatch' : 'fill'}" transform="matrix(${matrix.map((value) => value.toFixed(6)).join(' ')} ${pair(at(0, 0))})" width="${format(width)}" height="${format(height)}" rx="${format(radius)}"/>`,
			)
		}
		const near = radius * (1 - 0.5523)
		const corners = [
			[
				at(width - radius, 0),
				at(width - near, 0),
				at(width, near),
				at(width, radius),
			],
			[
				at(width, height - radius),
				at(width, height - near),
				at(width - near, height),
				at(width - radius, height),
			],
			[
				at(radius, height),
				at(near, height),
				at(0, height - near),
				at(0, height - radius),
			],
			[
				at(0, radius),
				at(0, near),
				at(near, 0),
				at(radius, 0),
			],
		] as const
		const arcs = corners.map(([from, a, b, to]) => `M${pair(from)}C${pair(a)} ${pair(b)} ${pair(to)}`).join('')
		this.#parts.push(`<path class="${classes}" d="${arcs}"/>`)
		for (const [index, arc] of corners.entries()) {
			const [[x1, y1], [x2, y2]] = [
				arc[3],
				corners[(index + 1) % 4]?.[0] ?? arc[3],
			]
			if (Math.hypot(x2 - x1, y2 - y1) > 0.01) {
				this.#parts.push(`<line class="${classes}" x1="${format(x1)}" y1="${format(y1)}" x2="${format(x2)}" y2="${format(y2)}"/>`)
			}
		}
	}

	#fill(polygon: readonly Point[]): void {
		this.#parts.push(`<path class="fill" d="M${polygon.map(pair).join('L')}Z"/>`)
	}

	#line(classes: string, ...points: readonly Point3[]): this {
		const flat = points.map((point) => projectFor(classes, point))
		this.#track(flat)
		for (const [index, [x, y]] of flat.slice(1).entries()) {
			const [fromX, fromY] = flat[index] ?? [
				x,
				y,
			]
			this.#parts.push(`<line class="${classes}" x1="${format(fromX)}" y1="${format(fromY)}" x2="${format(x)}" y2="${format(y)}"/>`)
		}
		return this
	}

	/** A flat rectangle on a plane. Add `face` to the classes to hide what is behind it. */
	draw(classes: string, plane: Plane, shape: Rect): this {
		this.#rect(classes, ...snapRect(plane, shape))
		return this
	}

	/** Straight lines on a plane, from point to point. */
	trace(classes: string, plane: Plane, points: readonly Point[]): this {
		return this.edge(classes, ...points.map((point) => onPlane(plane, point)))
	}

	/** A rectangle swept by `depth`: its back, its sides, then its face. */
	solid(plane: Plane, shape: Rect, depth: Point3, { weight = 'line' }: SolidOptions = {}): this {
		const [near, face] = snapRect(plane, shape)
		const sweep = snap(depth)
		const far: Plane = {
			...near,
			origin: add(near.origin, sweep),
		}
		const points = outline(face)
		const area = hull(
			[
				near,
				far,
			].flatMap((side) => points.map((point) => projectFor(weight, onPlane(side, point)))),
		)
		this.#fill(area)
		this.#rect(weight, far, face)
		// The outline leaves the face where its normal is at a right angle to the depth, in the coordinates of the plane.
		const [a, b]: Point =
			plane.name === 'front'
				? [
						2 * sin,
						1,
					]
				: [
						1,
						1,
					]
		const [first, second] = [
			farthest(face, [
				a,
				b,
			]),
			farthest(face, [
				-a,
				-b,
			]),
		]
		// Covers the sides, and with them the back edges that a solid object hides. It does not touch the outline.
		this.#fill(
			[
				onPlane(near, first),
				onPlane(far, first),
				onPlane(far, second),
				onPlane(near, second),
			].map((point) => projectFor(weight, point)),
		)
		for (const point of [
			first,
			second,
		]) {
			this.#line(weight, onPlane(near, point), onPlane(far, point))
		}
		this.#rect(`face ${weight}`, near, face)
		return this
	}

	/** A shaft and a head. The head has the same shape on the screen in every direction. */
	arrow(from: Point3, to: Point3): this {
		this.edge('key', from, to)
		const [start, tip] = [
			projectFor('key', snap(from)),
			projectFor('key', snap(to)),
		]
		const direction = Math.atan2(start[1] - tip[1], start[0] - tip[0])
		for (const turn of [
			-0.6,
			0.6,
		]) {
			const end: Point = [
				tip[0] + Math.cos(direction + turn) * 10,
				tip[1] + Math.sin(direction + turn) * 10,
			]
			this.#track([
				end,
			])
			this.#parts.push(`<line class="key" x1="${format(tip[0])}" y1="${format(tip[1])}" x2="${format(end[0])}" y2="${format(end[1])}"/>`)
		}
		return this
	}

	/** A half circle on two legs that stand on the plane line `v = 0`. */
	arch(classes: string, plane: Plane, width: number, leg: number): this {
		const r = width / 2
		const near = r * (1 - 0.5523)
		function at(u: number, v: number): Point {
			return projectFor(
				classes,
				onPlane(plane, [
					u,
					v,
				]),
			)
		}
		const curve = [
			at(0, -leg - near),
			at(near, -leg - r),
			at(r, -leg - r),
			at(width - near, -leg - r),
			at(width, -leg - near),
			at(width, -leg),
		]
		this.#track([
			at(0, 0),
			...curve,
		])
		this.#parts.push(`<path class="${classes}" d="M${pair(at(0, -leg))}C${curve.map(pair).join(' ')}"/>`)
		return this.trace(classes, plane, [
			[
				0,
				0,
			],
			[
				0,
				-leg,
			],
		]).trace(classes, plane, [
			[
				width,
				0,
			],
			[
				width,
				-leg,
			],
		])
	}

	/** A straight or bent line through points in space. */
	edge(classes: string, ...points: readonly Point3[]): this {
		return this.#line(classes, ...points.map(snap))
	}

	/** Text that lies on the front plane. */
	label(content: string, at: Point3, classes = ''): this {
		const [x, y] = project(at)
		this.#parts.push(`<text class="halo ${classes}" transform="matrix(${format(cos)} ${format(sin)} 0 1 ${format(x)} ${format(y)})">${content}</text>`)
		return this
	}

	/** Text that faces the reader, next to a point in space. */
	note(
		content: string,
		at: Point3,
		[dx, dy]: Point = [
			0,
			0,
		],
		anchor = 'start',
		classes = '',
	): this {
		const [x, y] = project(at)
		this.#parts.push(`<text class="halo ${classes}" text-anchor="${anchor}" x="${format(x + dx)}" y="${format(y + dy)}">${content}</text>`)
		return this
	}

	/** A dimension: extension lines, a measure line with ticks, and its value. */
	dimension(from: Point3, to: Point3, offset: Point3, content: string, shift: Point, anchor = 'middle'): this {
		function move([x, y, z]: Point3, scale: number): Point3 {
			return [
				x + offset[0] * scale,
				y + offset[1] * scale,
				z + offset[2] * scale,
			]
		}
		const start = move(from, 1)
		const end = move(to, 1)
		this.edge('hair', move(from, 0.15), move(from, 1.15)).edge('hair', move(to, 0.15), move(to, 1.15)).edge('line', start, end)
		for (const [x, y] of [
			project(start),
			project(end),
		]) {
			this.#parts.push(
				`<path class="line" d="M${pair([
					x - 4,
					y + 4,
				])}L${pair([
					x + 4,
					y - 4,
				])}"/>`,
			)
		}
		const middle: Point3 = [
			(start[0] + end[0]) / 2,
			(start[1] + end[1]) / 2,
			(start[2] + end[2]) / 2,
		]
		return this.note(content, middle, shift, anchor)
	}

	/** Width and height of the drawing, without its strokes. */
	get size(): Point {
		const { bottom, left, right, top } = this.#bounds
		return [
			right - left,
			bottom - top,
		]
	}

	/** The parts, centered in a box, with 1px lines on the pixel grid. */
	place(width: number, height: number, left = 0, top = 0): string {
		const { bottom, left: minX, right, top: minY } = this.#bounds
		const x = Math.floor(left + (width - minX - right) / 2) + 0.5
		const y = Math.floor(top + (height - minY - bottom) / 2) + 0.5
		return `<g transform="translate(${x} ${y})">${this.#parts.join('')}</g>`
	}
}

function svg(title: string, width: number, height: number, body: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" role="img" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${title}</title><style>${style}</style><path fill="var(--bg)" d="M0 0h${width}v${height}H0z"/>${body}</svg>\n`
}

/** Two radii for all objects in a module figure: large from 48 units, small below. */
const corner = {
	large: 10,
	small: 6,
}

/** A window: the base solid of the identity. `lines` are [left, top, width]; `key` is the index of the key line. */
function pane(drawing: Drawing, plane: Plane, width: number, height: number, lines: readonly Point3[] = [], key = -1): void {
	drawing.solid(
		plane,
		rect(width, height, 10),
		[
			0,
			0,
			6,
		],
	)
	for (const [index, [left, top, length]] of lines.entries()) {
		drawing.draw(index === key ? 'key' : 'line', plane, rect(length, 6, 3, left, top))
	}
}

// ── Figures ──────────────────────────────────────────────────────────────────

function windowFigure(): string {
	const plane = front(0, 0, 0)
	const drawing = new Drawing().solid(
		plane,
		rect(440, 300, 20),
		[
			0,
			0,
			16,
		],
	)
	drawing.draw('line', plane, rect(424, 36, 12, 8, 8)).draw('line', plane, rect(424, 44, 12, 8, 248))
	for (const x of [
		28,
		48,
		68,
	]) {
		drawing.draw('line', plane, circle(x, 26, 6))
	}
	const lines: readonly Point3[] = [
		[
			24,
			64,
			48,
		],
		[
			24,
			90,
			32,
		],
		[
			68,
			90,
			150,
		],
		[
			24,
			116,
			250,
		],
		[
			24,
			142,
			340,
		],
		[
			24,
			168,
			180,
		],
		[
			56,
			194,
			70,
		],
		[
			138,
			194,
			84,
		],
		[
			56,
			220,
			200,
		],
	]
	for (const [index, [left, top, length]] of lines.entries()) {
		drawing.draw(index === 4 ? 'key' : 'line', plane, rect(length, 12, 6, left, top))
	}
	drawing
		.trace('line', plane, [
			[
				26,
				262,
			],
			[
				36,
				270,
			],
			[
				26,
				278,
			],
		])
		.draw('line', plane, rect(10, 20, 4, 48, 260))
	return svg('A window drawn in 2:1 projection: gray outlines and one black key line', 720, 560, drawing.place(720, 560))
}

/** The window of the home page, at the size of its place. */
function heroFigure(): string {
	const plane = front(0, 0, 0)
	const drawing = new Drawing().solid(
		plane,
		rect(270, 180, 16),
		[
			0,
			0,
			14,
		],
	)
	drawing.draw('line', plane, rect(258, 26, 10, 6, 6)).draw('line', plane, rect(258, 30, 10, 6, 144))
	for (const x of [
		20,
		34,
		48,
	]) {
		drawing.draw('line', plane, circle(x, 19, 4))
	}
	const lines: readonly Point3[] = [
		[
			18,
			44,
			60,
		],
		[
			18,
			62,
			150,
		],
		[
			18,
			80,
			214,
		],
		[
			34,
			98,
			90,
		],
		[
			34,
			116,
			128,
		],
	]
	for (const [index, [left, top, length]] of lines.entries()) {
		drawing.draw(index === 2 ? 'key' : 'line', plane, rect(length, 9, 4.5, left, top))
	}
	drawing
		.trace('line', plane, [
			[
				18,
				153,
			],
			[
				25,
				159,
			],
			[
				18,
				165,
			],
		])
		.draw('line', plane, rect(8, 14, 3, 34, 152))
	return svg('nextcontext', 320, 320, drawing.place(320, 320))
}

function projectionFigure(): string {
	const size = 150
	const drawing = new Drawing().solid(front(0, 0, 0), rect(size, size, 16), [
		0,
		0,
		size,
	])
	drawing
		.edge(
			'key',
			[
				0,
				size + 28,
				0,
			],
			[
				size,
				size + 28,
				0,
			],
		)
		.edge(
			'key',
			[
				size + 28,
				size,
				0,
			],
			[
				size + 28,
				size,
				size,
			],
		)
		.edge(
			'key',
			[
				-28,
				0,
				0,
			],
			[
				-28,
				size,
				0,
			],
		)
		.note(
			'x',
			[
				size / 2,
				size + 28,
				0,
			],
			[
				-8,
				22,
			],
			'end',
			'strong',
		)
		.note(
			'z',
			[
				size + 28,
				size,
				size / 2,
			],
			[
				10,
				20,
			],
			'start',
			'strong',
		)
		.note(
			'y',
			[
				-28,
				size / 2,
				0,
			],
			[
				-14,
				4,
			],
			'end',
			'strong',
		)
		.label(
			'front',
			[
				20,
				32,
				0,
			],
			'strong',
		)
	const angles = [
		[
			'x',
			'matrix(.894 .447 0 1 0 0)',
			'down 26.565°',
		],
		[
			'y',
			'vertical, true length',
			'90°',
		],
		[
			'z',
			'matrix(.894 -.447 0 1 0 0)',
			'up 26.565°',
		],
	] as const
	const notes = angles
		.map(([axis, matrix, angle], index) => {
			const y = 150 + index * 64
			return `<path class="hair" d="M560 ${y + 34.5}H920"/><text class="strong" x="560" y="${y}">${axis}</text><text x="592" y="${y}">${angle}</text><text class="code" x="592" y="${y + 20}">${matrix}</text>`
		})
		.join('')
	return svg('The three axes of the projection, all at true length', 960, 440, drawing.place(520, 440) + notes)
}

function anatomyFigure(): string {
	const plane = front(0, 0, 0)
	const drawing = new Drawing().solid(
		plane,
		rect(320, 200, 16),
		[
			0,
			0,
			16,
		],
	)
	drawing.trace('line', plane, [
		[
			0,
			40,
		],
		[
			320,
			40,
		],
	])
	for (const x of [
		20,
		36,
		52,
	]) {
		drawing.draw('line', plane, circle(x, 20, 5))
	}
	for (const [index, length] of [
		120,
		220,
		260,
		160,
	].entries()) {
		drawing.draw(index === 2 ? 'key' : 'line', plane, rect(length, 12, 6, 24, 64 + index * 28))
	}
	drawing
		.dimension(
			[
				0,
				200,
				0,
			],
			[
				320,
				200,
				0,
			],
			[
				0,
				40,
				0,
			],
			'320',
			[
				-10,
				20,
			],
			'end',
		)
		.dimension(
			[
				0,
				0,
				0,
			],
			[
				0,
				200,
				0,
			],
			[
				-40,
				0,
				0,
			],
			'200',
			[
				-12,
				4,
			],
			'end',
		)
		.dimension(
			[
				320,
				200,
				0,
			],
			[
				320,
				200,
				16,
			],
			[
				0,
				40,
				0,
			],
			'depth 16',
			[
				16,
				14,
			],
			'start',
		)
		.dimension(
			[
				284,
				120,
				0,
			],
			[
				284,
				132,
				0,
			],
			[
				86,
				0,
				0,
			],
			'pill 12',
			[
				14,
				4,
			],
			'start',
		)
	const bend: Point3 = [
		5,
		5,
		0,
	]
	drawing
		.edge(
			'line',
			bend,
			[
				5,
				-60,
				0,
			],
		)
		.note(
			'radius 16',
			[
				5,
				-60,
				0,
			],
			[
				0,
				-8,
			],
			'middle',
		)
	return svg('A window with its dimensions: width, height, depth, radius and line height', 720, 520, drawing.place(720, 520, 0, 12))
}

function layersFigure(): string {
	const drawing = new Drawing()
	const [width, height, gap] = [
		250,
		180,
		210,
	]
	const corners: readonly Point[] = [
		[
			0,
			0,
		],
		[
			0,
			height,
		],
		[
			width,
			height,
		],
	]
	for (const layer of [
		2,
		1,
		0,
	]) {
		const z = layer * gap
		const plane = front(0, 0, z)
		if (layer < 2) {
			for (const [x, y] of corners) {
				drawing.edge(
					'hair dash',
					[
						x,
						y,
						z,
					],
					[
						x,
						y,
						z + gap,
					],
				)
			}
		}
		drawing.draw('face line', plane, rect(width, height, 16))
		if (layer === 1) {
			drawing
				.draw('line', plane, rect(210, 28, 8, 20, 20))
				.draw('line', plane, rect(97, 92, 8, 20, 64))
				.draw('line', plane, rect(97, 92, 8, 133, 64))
		}
		if (layer === 0) {
			for (const [index, length] of [
				90,
				200,
				160,
				210,
				120,
			].entries()) {
				drawing.draw(index === 3 ? 'key' : 'line', plane, rect(length, 10, 5, 20, 24 + index * 28))
			}
		}
		drawing.label(
			[
				'3 text',
				'2 line',
				'1 paper',
			][layer] ?? '',
			[
				20,
				-10,
				z,
			],
			'strong',
		)
	}
	return svg('An exploded page: paper, then lines, then text with one key line', 960, 520, drawing.place(960, 520))
}

function paletteFigure(): string {
	const [width, height] = [
		960,
		560,
	]
	const roles: Record<Name, string> = {
		bg: 'page, faces',
		border: 'dividers',
		'code-bg': 'code',
		fg: 'text, key line',
		line: 'outlines',
		muted: 'second text',
	}
	const body = (
		[
			'light',
			'dark',
		] as const
	)
		.map((mode, row) => {
			function color(name: Name): string {
				return `oklch(${lightness(mode, name)}% 0 0)`
			}
			const top = row * 280
			const tiles = names
				.map((name, index) => {
					const left = 24 + index * 152
					const tile = new Drawing()
						.solid(
							floor(0, 0, 0),
							rect(64, 64, 12),
							[
								0,
								12,
								0,
							],
						)
						.draw('swatch', floor(0, 0, 0), rect(64, 64, 12))
					const ratio = name === 'bg' ? '' : `${contrast(lightness(mode, name), lightness(mode, 'bg')).toFixed(2)}:1`
					const text = [
						`--${name}`,
						`${lightness(mode, name)}%`,
						ratio,
						roles[name],
					]
						.map((line, at) => `<text style="fill:${color(at === 0 ? 'fg' : 'muted')}" text-anchor="middle" x="${left + 76}" y="${top + 172 + at * 20}">${line}</text>`)
						.join('')
					return `<g style="--bg:${color('bg')};--line:${color('line')};--swatch:${color(name)}">${tile.place(152, 80, left, top + 56)}</g>${text}`
				})
				.join('')
			return `<path fill="${color('bg')}" d="M0 ${top}h${width}v280H0z"/><text style="fill:${color('fg')}" x="40" y="${top + 36}">${mode}</text>${tiles}`
		})
		.join('')
	return svg(
		'The six colors in light and dark mode, with their contrast on the page',
		width,
		height,
		`<style>rect.swatch{fill:var(--swatch)}path.swatch,line.swatch{fill:none;stroke:var(--line)}</style>${body}`,
	)
}

function lineFigure(): string {
	const strokes = [
		[
			'hair',
			'--border, 1px',
			'dividers',
		],
		[
			'line',
			'--line, 1px',
			'outlines',
		],
		[
			'line dash',
			'--line, 1px, 4 4',
			'hidden or pending',
		],
		[
			'key',
			'--fg, 2px',
			'the key line, focus',
		],
	] as const
	const left = strokes
		.map(([classes, token, use], index) => {
			const y = 64 + index * 56
			return `<path class="${classes}" d="M40 ${classes === 'key' ? y : y + 0.5}H200"/><text class="strong" x="224" y="${y - 2}">${token}</text><text x="224" y="${y + 16}">${use}</text>`
		})
		.join('')
	const right = [
		[
			4,
			'small',
			'inline code',
		],
		[
			8,
			'default',
			'controls, boxes',
		],
		[
			16,
			'large',
			'windows, figures',
		],
	]
		.map(([radius, name, use], index) => {
			const x = 480 + index * 156
			const r = Number(radius)
			return `<rect class="line" x="${x}.5" y="56.5" width="112" height="112" rx="${r}"/><path class="key" d="M${x} ${56 + r + 24}V${56 + r}a${r} ${r} 0 0 1 ${r} ${-r}h24"/><text class="strong" x="${x}" y="200">${name} ${r}</text><text x="${x}" y="220">${use}</text>`
		})
		.join('')
	return svg('The four strokes and the three radii', 960, 280, left + right)
}

function caption(content: string, x: number, y: number): string {
	return `<text x="${x}" y="${y}">${content}</text>`
}

function strong(content: string, x: number, y: number, size = 15): string {
	return `<text class="strong" style="font-size:${size}px" x="${x}" y="${y}">${content}</text>`
}

function box(x: number, y: number, width: number, height: number, classes = 'line'): string {
	return `<rect class="${classes}" x="${x + 0.5}" y="${y + 0.5}" width="${width}" height="${height}" rx="8"/>`
}

function componentsFigure(): string {
	const rows = [
		[
			'Option',
			'Default',
		],
		[
			'cacheLife',
			'default',
		],
		[
			'cacheTag',
			'none',
		],
	]
	const table = rows
		.map(([first = '', second = ''], index) => {
			const y = 420 + index * 40
			const cells = index === 0 ? strong(first, 536, y + 25, 14) + strong(second, 736, y + 25, 14) : caption(first, 536, y + 25) + caption(second, 736, y + 25)
			return `${index > 0 ? `<path class="hair" d="M521 ${y + 0.5}h399"/>` : ''}${cells}`
		})
		.join('')
	const body = [
		caption('Navigation: the current module has the key line', 40, 40),
		strong('Routing', 40, 76),
		strong('Caching', 136, 76),
		strong('Errors', 232, 76),
		'<path class="key" d="M136 85h64"/>',
		caption('Search: rest and focus', 40, 132),
		box(40, 148, 184, 36),
		caption('Search', 54, 171),
		box(248, 148, 184, 36),
		'<rect class="key" x="245" y="145" width="191" height="43" rx="11"/>',
		strong('cache', 262, 171, 14),
		caption('Link: rest and hover', 40, 236),
		strong('Cache Components', 40, 268),
		'<path d="M40 273.5h144" stroke="var(--fg)"/>',
		strong('Cache Components', 248, 268),
		'<path class="key" d="M248 274h144"/>',
		caption('Card', 40, 324),
		box(40, 340, 392, 156),
		strong('Caching', 60, 374, 21),
		caption('Lifetimes and tags; the static shell.', 60, 400),
		strong('use cache', 60, 436),
		'<path d="M60 441.5h81" stroke="var(--fg)"/>',
		strong('Revalidation', 60, 468),
		'<path d="M60 473.5h108" stroke="var(--fg)"/>',
		caption('Code block and inline code', 520, 40),
		'<rect x="520.5" y="56.5" width="400" height="128" rx="8" fill="var(--code-bg)" stroke="var(--border)"/>',
		...[
			"import { cacheLife } from 'next/cache'",
			'',
			'export async function getPosts() {',
			"  'use cache'",
			"  cacheLife('hours')",
		].map((line, index) => `<text class="code" xml:space="preserve" style="fill:var(--fg)" x="536" y="${84 + index * 21}">${line}</text>`),
		caption('Add', 520, 219),
		'<rect x="552" y="202" width="86" height="24" rx="4" fill="var(--code-bg)"/><text class="code" style="fill:var(--fg)" x="560" y="219">use cache</text>',
		caption('to the function.', 648, 219),
		caption('Note', 520, 268),
		'<path class="line" d="M520.5 284v44"/>',
		caption('A short lifetime leaves the page', 536, 302),
		caption('out of the static shell.', 536, 322),
		caption('Table', 520, 404),
		box(520, 420, 400, 120),
		table,
		caption('Pager', 40, 548),
		'<path class="hair" d="M40 564.5h392"/>',
		strong('‹ Navigation', 40, 594),
		'<text class="strong" style="font-size:15px" text-anchor="end" x="432" y="594">Data Fetching ›</text>',
	].join('')
	return svg('The components of the site at full size', 960, 624, body)
}

// ── Module figures: one object and one key line each ─────────────────────────

const copyLines: readonly Point3[] = [
	[
		12,
		16,
		30,
	],
	[
		12,
		32,
		52,
	],
	[
		12,
		48,
		40,
	],
]

const moduleFigures: Record<string, (drawing: Drawing) => void> = {
	assets(drawing: Drawing): void {
		pane(drawing, front(0, 0, 0), 92, 76)
		drawing.draw('line', front(0, 0, 0), circle(24, 24, 7)).trace('key', front(0, 0, 0), [
			[
				12,
				62,
			],
			[
				36,
				40,
			],
			[
				50,
				52,
			],
			[
				64,
				34,
			],
			[
				80,
				52,
			],
		])
	},
	caching(drawing: Drawing): void {
		for (const z of [
			44,
			22,
		]) {
			pane(drawing, front(0, 0, z), 72, 70)
		}
		pane(drawing, front(0, 0, 0), 72, 70, copyLines, 1)
	},
	components(drawing: Drawing): void {
		drawing.solid(
			floor(0, 0, 0),
			rect(88, 88, corner.large),
			[
				0,
				12,
				0,
			],
		)
		drawing.solid(
			floor(28, -24, 28),
			rect(32, 32, corner.small),
			[
				0,
				24,
				0,
			],
			{
				weight: 'key',
			},
		)
	},
	data(drawing: Drawing): void {
		// The gap is wide, because the sides of an ellipse are almost vertical: with a small gap the discs look joined.
		for (const y of [
			60,
			30,
			0,
		]) {
			// This radius puts both sides of the cylinder on whole pixels.
			drawing.solid(
				floor(0, y, 0),
				circle(32.42, 32.42, 32.42),
				[
					0,
					12,
					0,
				],
				{
					weight: y === 0 ? 'key' : 'line',
				},
			)
		}
	},
	discoverable(drawing: Drawing): void {
		pane(drawing, front(0, 0, 0), 84, 84, copyLines)
		const lens = front(34, 34, -18)
		drawing.draw('face key', lens, circle(24, 24, 20)).trace('key', lens, [
			[
				38,
				38,
			],
			[
				56,
				56,
			],
		])
	},
	endpoints(drawing: Drawing): void {
		for (const y of [
			56,
			28,
			0,
		]) {
			const plane = front(0, y, 0)
			drawing.solid(
				plane,
				rect(68, 22, corner.small),
				[
					0,
					0,
					44,
				],
			)
			drawing.draw('line', plane, circle(14, 11, 3)).draw('line', plane, circle(26, 11, 3))
		}
		drawing.arrow(
			[
				68,
				39,
				22,
			],
			[
				108,
				39,
				22,
			],
		)
	},
	errors(drawing: Drawing): void {
		const plane = front(0, 0, 0)
		pane(drawing, plane, 92, 76)
		drawing
			.trace('line', plane, [
				[
					0,
					18,
				],
				[
					92,
					18,
				],
			])
			.trace('key', plane, [
				[
					36,
					36,
				],
				[
					56,
					56,
				],
			])
			.trace('key', plane, [
				[
					56,
					36,
				],
				[
					36,
					56,
				],
			])
	},
	foundations(drawing: Drawing): void {
		drawing.solid(
			floor(-8, 56, -8),
			rect(88, 88, corner.large),
			[
				0,
				12,
				0,
			],
			{
				weight: 'key',
			},
		)
		for (const y of [
			32,
			8,
		]) {
			drawing.solid(
				floor(0, y, 0),
				rect(72, 72, corner.large),
				[
					0,
					12,
					0,
				],
			)
		}
	},
	guides(drawing: Drawing): void {
		for (const step of [
			3,
			2,
			1,
			0,
		]) {
			drawing.solid(floor(0, 72 - step * 20, step * 24), rect(56, 24, corner.small), [
				0,
				20 + step * 20,
				0,
			])
		}
		const path: Point3[] = []
		for (const step of [
			0,
			1,
			2,
			3,
		]) {
			path.push(
				[
					28,
					72 - step * 20,
					step * 24,
				],
				[
					28,
					72 - step * 20,
					step * 24 + 24,
				],
			)
		}
		drawing.edge('key', ...path)
	},
	mutations(drawing: Drawing): void {
		const plane = front(0, 0, 0)
		pane(drawing, plane, 84, 88)
		drawing
			.draw('line', plane, rect(60, 14, 5, 12, 14))
			.draw('line', plane, rect(60, 14, 5, 12, 36))
			.solid(
				front(20, 54, -8),
				rect(36, 16, corner.small),
				[
					0,
					0,
					8,
				],
				{
					weight: 'key',
				},
			)
	},
	navigation(drawing: Drawing): void {
		pane(drawing, front(0, 0, 72), 60, 64, [
			[
				12,
				16,
				24,
			],
			[
				12,
				32,
				36,
			],
		])
		pane(drawing, front(0, 0, 0), 60, 64, [
			[
				12,
				16,
				24,
			],
			[
				12,
				32,
				36,
			],
		])
		drawing.arrow(
			[
				30,
				102,
				0,
			],
			[
				30,
				102,
				72,
			],
		)
	},
	operate(drawing: Drawing): void {
		drawing.solid(
			front(0, 0, 0),
			rect(100, 56, corner.large),
			[
				0,
				0,
				48,
			],
		)
		for (const x of [
			16,
			30,
			44,
			58,
			72,
			86,
		]) {
			drawing.edge(
				'line',
				[
					x,
					10,
					0,
				],
				[
					x,
					46,
					0,
				],
			)
		}
		drawing.arrow(
			[
				50,
				0,
				24,
			],
			[
				50,
				-40,
				24,
			],
		)
	},
	quality(drawing: Drawing): void {
		const plane = front(0, 0, 0)
		pane(drawing, plane, 84, 88, [
			[
				34,
				20,
				36,
			],
			[
				34,
				42,
				28,
			],
			[
				34,
				64,
				36,
			],
		])
		drawing
			.draw('line', plane, rect(12, 12, 2.5, 12, 17))
			.trace('key', plane, [
				[
					11,
					44,
				],
				[
					17,
					51,
				],
				[
					27,
					36,
				],
			])
			.draw('line', plane, rect(12, 12, 2.5, 12, 61))
	},
	routing(drawing: Drawing): void {
		const tile = rect(24, 24, corner.small)
		drawing.edge(
			'line',
			[
				12,
				0,
				12,
			],
			[
				12,
				0,
				44,
			],
			[
				-32,
				0,
				44,
			],
			[
				-32,
				0,
				76,
			],
		)
		drawing.edge(
			'line',
			[
				12,
				0,
				44,
			],
			[
				12,
				0,
				76,
			],
		)
		drawing.edge(
			'key',
			[
				12,
				0,
				12,
			],
			[
				12,
				0,
				44,
			],
			[
				56,
				0,
				44,
			],
			[
				56,
				0,
				76,
			],
		)
		for (const x of [
			-44,
			0,
			44,
		]) {
			drawing.solid(
				floor(x, -8, 76),
				tile,
				[
					0,
					8,
					0,
				],
			)
		}
		drawing.solid(
			floor(0, -8, 0),
			tile,
			[
				0,
				8,
				0,
			],
		)
	},
	security(drawing: Drawing): void {
		const plane = front(0, 0, 0)
		drawing.solid(
			plane,
			rect(72, 60, corner.large),
			[
				0,
				0,
				16,
			],
		)
		drawing.arch('key', front(16, 0, 8), 40, 14)
		drawing.draw('line', plane, circle(36, 26, 6)).trace('line', plane, [
			[
				36,
				32,
			],
			[
				36,
				42,
			],
		])
	},
}

function moduleDrawing(slug: string): Drawing {
	const drawing = new Drawing()
	moduleFigures[slug]?.(drawing)
	if (Math.max(...drawing.size) > 152) {
		throw new Error(`${slug}: the drawing is ${drawing.size.map(Math.round).join(' by ')}, more than 152 in a box of 160`)
	}
	return drawing
}

function modulesFigure(list: readonly string[]): string {
	const body = list
		.map((slug, index) => {
			const [left, top] = [
				(index % 5) * 192,
				Math.floor(index / 5) * 208,
			]
			return `${moduleDrawing(slug).place(192, 168, left, top + 8)}<text text-anchor="middle" x="${left + 96}" y="${top + 194}">${slug}</text>`
		})
		.join('')
	return svg('One figure per module', 960, Math.ceil(list.length / 5) * 208 + 16, body)
}

/** The site mark: a window with its key line, thick enough for 16px. */
function markFigure(): string {
	const plane = front(0, 0, 0)
	const drawing = new Drawing().solid(
		plane,
		rect(21, 16, 5),
		[
			0,
			0,
			4,
		],
		{
			weight: 'key',
		},
	)
	drawing
		.trace('key', plane, [
			[
				5,
				5,
			],
			[
				12,
				5,
			],
		])
		.trace('key', plane, [
			[
				5,
				11,
			],
			[
				15,
				11,
			],
		])
	return svg('nextcontext', 32, 32, drawing.place(32, 32))
}

const { modules } = await import('../src/lib/site.ts')
const slugs = modules.map((module) => module.slug)
const missing = slugs.filter((slug) => !Object.hasOwn(moduleFigures, slug))
if (missing.length > 0) {
	throw new Error(`No figure for: ${missing.join(', ')}`)
}

const site = join(root, '../public/figures')
/** Paths from `.design`. */
const files: Record<string, string> = {
	'../public/figures/hero.svg': heroFigure(),
	'../src/app/icon.svg': markFigure(),
	'figures/anatomy.svg': anatomyFigure(),
	'figures/components.svg': componentsFigure(),
	'figures/layers.svg': layersFigure(),
	'figures/line.svg': lineFigure(),
	'figures/modules.svg': modulesFigure(slugs),
	'figures/palette.svg': paletteFigure(),
	'figures/projection.svg': projectionFigure(),
	'figures/window.svg': windowFigure(),
}
for (const { slug, title } of modules) {
	files[`../public/figures/${slug}.svg`] = svg(title, 160, 160, moduleDrawing(slug).place(160, 160))
}

// Depth comes from the projection only.
for (const [name, content] of Object.entries(files)) {
	const effect = /gradient|shadow|filter|opacity|blur/i.exec(content)?.[0]
	if (effect) {
		throw new Error(`${name}: "${effect}" is not allowed; draw depth with lines`)
	}
}

await mkdir(site, {
	recursive: true,
})
await Promise.all(Object.entries(files).map(([name, content]) => Bun.write(join(root, name), content)))
process.stdout.write(`Wrote ${Object.keys(files).length} figures\n`)
