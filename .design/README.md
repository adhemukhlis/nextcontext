# nextcontext design system

![A window drawn in 2:1 projection, with one black key line](figures/window.svg)

White paper, black ink, thin lines. Objects are drawn as solids in one fixed projection, and one thick line shows where to look.

The site uses it: the tokens are in [src/styles/tokens.css](../src/styles/tokens.css), and the rules in [src/styles/global.css](../src/styles/global.css).

## Principles

1. **Line first.** A line gives an object its shape. A fill only hides what is behind it, or marks code.
2. **One key line.** Each figure has one object in `--fg` at 2px. Everything else is a 1px gray line. Only the figures that explain this system, such as the axes, have more. In the interface, the key line marks focus, hover and the current item.
3. **Monochrome.** Every color has zero chroma. State is shown with weight, underline, dash or words, never with hue.
4. **Depth by projection.** No shadow, gradient, blur, glow or transparency. An object looks solid because its sides are drawn.
5. **Figures are drawn, text is flat.** The projection is for figures. Navigation, text, code and controls stay flat, so that they are easy to read.

## Color

![The six colors in light and dark mode](figures/palette.svg)

| Token       | Light              | Dark               | Use                              |
| ----------- | ------------------ | ------------------ | -------------------------------- |
| `--bg`      | `oklch(100% 0 0)`  | `oklch(17.8% 0 0)` | Page and the faces of objects    |
| `--fg`      | `oklch(17.8% 0 0)` | `oklch(100% 0 0)`  | Text, links and the key line     |
| `--muted`   | `oklch(45% 0 0)`   | `oklch(72% 0 0)`   | Secondary text                   |
| `--line`    | `oklch(62% 0 0)`   | `oklch(52% 0 0)`   | Outlines of objects and controls |
| `--border`  | `oklch(88% 0 0)`   | `oklch(32% 0 0)`   | Dividers, which carry no meaning |
| `--code-bg` | `oklch(97% 0 0)`   | `oklch(22% 0 0)`   | Code blocks and inline code      |

White is `#ffffff`. Black is `oklch(17.8% 0 0)`, which is `#111111`:

- Its contrast on white is 18.87:1. WCAG 2.2 asks for 4.5:1 at level AA and 7:1 at level AAA.
- Pure black gives 21:1. That adds nothing for conformance, and some readers find the hardest contrast tiring in long text.
- It is the black that the icon, the manifest and the Open Graph images already use.
- It works as the page color in dark mode, where the same pair is reversed.

| Pair                | Target | Light   | Dark    |
| ------------------- | ------ | ------- | ------- |
| `--fg` on `--bg`    | 7:1    | 18.87:1 | 18.87:1 |
| `--muted` on `--bg` | 7:1    | 7.44:1  | 7.61:1  |
| `--line` on `--bg`  | 3:1    | 3.64:1  | 3.43:1  |

`--border` is below 3:1 on purpose. Do not use it for the only edge of a control.

Print uses pure black on white.

## Line and radius

![The four strokes and the three radii](figures/line.svg)

| Token            | Value  | Use                                           |
| ---------------- | ------ | --------------------------------------------- |
| `--stroke`       | `1px`  | Outlines and dividers                         |
| `--stroke-key`   | `2px`  | The key line                                  |
| `--radius-small` | `4px`  | Inline code                                   |
| `--radius`       | `8px`  | Default: controls, cards, code blocks, tables |
| `--radius-large` | `16px` | Windows and large figures                     |

- Line ends and joins are round.
- Dividers, lists and page navigation end at the same edges as the header and the footer (`--page`). Text, code and tables keep `--measure`.
- Inside a rounded box, the inner radius is the outer radius minus the gap. With a gap of 8px, 16px becomes 8px.
- A line of text in a figure is a pill: its radius is half of its height.
- A dashed line (`4 4`) is something hidden, pending or not there yet.

## Projection

![The three axes of the projection](figures/projection.svg)

Figures use a 2:1 dimetric projection: the x axis goes one unit down for every two across, z goes up by the same slope, and y stays vertical. The three axes have the same scale, so a length in a figure can be measured along any of them.

| Plane | SVG transform                      |
| ----- | ---------------------------------- |
| Front | `matrix(.894 .447 0 1 0 0)`        |
| Side  | `matrix(.894 -.447 0 1 0 0)`       |
| Floor | `matrix(.894 .447 .894 -.447 0 0)` |

- The front face looks to the lower left, and depth goes to the upper right. Do not mirror or rotate it.
- There is no perspective: parallel lines stay parallel.
- A transform also changes the stroke, so transform only the fill. The outline is drawn in screen coordinates, and has one width all around.
- A round corner has no edge. Do not draw a line down the side from it: only the two lines where the outline turns away join the front to the back.

![A window with its dimensions](figures/anatomy.svg)

Dimension lines run along an axis, with a short tick at each end. Extension lines use `--border`, the measure uses `--line`, and the value uses `--muted`, facing the reader.

![An exploded page: paper, line and text](figures/layers.svg)

To explain a structure, move its layers apart along z and join the corners with dashed lines. A page has three layers: paper, line, then text.

## Rendering

A browser has no useful switch for the quality of antialiasing, so the figures give it lines that are easy to draw.

| Technique                                 | Where                        | Result                                                                                                                                   |
| ----------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `<line>` for straight edges, not `<path>` | `build.ts`                   | Smooth slopes: Chrome with a GPU gives a `<path>` far fewer shades of gray. Only the short corner arcs are paths                         |
| Two filled `<ellipse>`, not a stroke      | `build.ts`                   | A circle on the floor has an even line. As a stroke it has five shades of gray, and looks dotted where a dark pixel is next to pale ones |
| Pixel grid                                | `build.ts`                   | Most vertical edges cover whole pixels, and slopes stay exactly 2:1. Lengths move by about half a pixel at most                          |
| `paint-order: stroke`                     | Labels in the drawing        | A `--bg` edge keeps lines away from the letters                                                                                          |
| Text                                      | Figures with labels          | In `<img>` a label falls back to an installed font. The figures of the site have no text, so they are plain `<img>` files                |
| `prefers-contrast: more`                  | `tokens.css`                 | `--line` becomes `--fg`, and `--border` becomes `--muted`                                                                                |
| `font-synthesis`, `text-wrap`, `text-box` | `global.css`                 | No fake italic, even headings, exact gaps                                                                                                |
| `-webkit-font-smoothing`                  | `global.css`, dark mode only | Light text on macOS is less heavy                                                                                                        |

- Show a figure at its natural size. A smaller one has thinner, lighter lines, and its edges can fall between pixels.
- Do not use `vector-effect: non-scaling-stroke`: Chrome then draws the shape as a path, and the slopes are jagged again.
- `shape-rendering: geometricPrecision` changes nothing here, and `crispEdges` makes slopes jagged.
- Keep lines at 1px on dense screens too. At 0.75px the edges fall between pixels again.
- `text-box` removes space around a heading, so its margins are larger than before.
- Do not build the projection of a page with CSS 3D transforms: text and lines can blur.

## Typography

Two fonts, as today: DM Mono for text and Cascadia Code for code.

| Role             | Size                          | Weight             | Color                       |
| ---------------- | ----------------------------- | ------------------ | --------------------------- |
| `h1`             | `clamp(1.75rem, 4vw, 2.5rem)` | 500                | `--fg`                      |
| `h2`             | `1.35rem`                     | 500                | `--fg`                      |
| `h3`             | `1.1rem`                      | 500                | `--fg`                      |
| Lead             | `1.15rem`                     | 400                | `--muted`                   |
| Body             | `0.9375rem`                   | 400                | `--fg`                      |
| Meta             | `0.875rem`                    | 400                | `--muted`                   |
| Text in a figure | `13px`                        | 400, 500 for names | `--muted`, `--fg` for names |

Spacing is a multiple of 4px: 4, 8, 12, 16, 20, 24, 32 and 48.

## Components

![The components of the site](figures/components.svg)

| Component       | Rest                                          | Active                                                                                                                               |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Link in text    | `--fg`, 1px underline                         | Hover: 2px underline                                                                                                                 |
| Navigation link | `--fg`, no underline                          | Hover: 1px underline. Current: 2px underline and `aria-current`; the site does not show it, because its layout does not know the URL |
| Search input    | 1px `--line`, `--radius`                      | Focus: 2px `--fg` outline, 2px offset                                                                                                |
| Card            | 1px `--line`, `--radius`, no fill             | None: the links inside are the targets                                                                                               |
| Code block      | `--code-bg`, 1px `--border`, `--radius`       | None                                                                                                                                 |
| Inline code     | `--code-bg`, `--radius-small`, no line        | None                                                                                                                                 |
| Note            | 1px `--line` at the start                     | None                                                                                                                                 |
| Table           | 1px `--line` outside, `--border` between rows | None                                                                                                                                 |
| Pager           | 1px `--border` above                          | As a link                                                                                                                            |

An error says so in words. It has no color of its own.

## Figures

![One figure per module](figures/modules.svg)

Each module has a figure of 160 by 160 in [public/figures](../public/figures), named after its slug. The key line marks the idea of the module: the base in `foundations`, the chosen path in `routing`, the client island in `components`.

![The mark](../src/app/icon.svg)

The mark is a small window, drawn only with the key line. It is the icon of the site. Elsewhere, use it from 24px up.

For a new figure:

- Start from a window, a box, a tile or a cylinder, and use as few objects as the idea needs.
- Use the two radii of `corner` in `build.ts`: 10 for an object, 6 for a small one. Plates are 12 deep. An arrow comes from `arrow()`.
- Keep the drawing within 152 by 152, so that it does not touch the edge of its box. The build stops at a larger one.
- Leave a gap that shows at the sides between stacked objects: 12 between plates, 18 between discs. With less, their sides look joined.
- Give it one key line. If two things need it, draw two figures.
- Fill the faces with `--bg`, and draw from back to front.
- Give the SVG a `<title>`, and write an `alt` text where the page needs one.
- Keep text at 13px or more, at the size where the figure is shown.

## Do and don't

| Do                                    | Don't                                            |
| ------------------------------------- | ------------------------------------------------ |
| Draw the sides of an object           | Add `box-shadow`, `drop-shadow` or a gradient    |
| Use `--fg` at 2px once per figure     | Make several lines bold                          |
| Use `--line` for the edge of an input | Use `--border` for it                            |
| Underline a link                      | Show a link only by its shade of gray            |
| Use the same projection everywhere    | Mix in isometric, perspective or a mirrored view |

## Files

| File                                                                         | Content                                                                                                       |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [src/styles/tokens.css](../src/styles/tokens.css)                            | The source of the tokens                                                                                      |
| [build.ts](build.ts)                                                         | Draws every SVG. Fails on a low contrast, a module without a figure, or a shadow, gradient, filter or opacity |
| [figures](figures)                                                           | Output: the figures of this document                                                                          |
| [public/figures](../public/figures), [src/app/icon.svg](../src/app/icon.svg) | Output: the figures and the icon of the site                                                                  |

Do not edit the output by hand. After a change to the tokens, a module or a figure, run:

```bash
bun .design/build.ts
```

Each SVG contains the tokens and follows `prefers-color-scheme`. The colors are OKLCH, so open the files in a browser; other SVG tools may show them black. `next/og` does not read `oklch()`, so `src/lib/og.tsx` has the same grays in hex.
