Build `/dashboard` with the heading `Dashboard` and three figures from `src/lib/metrics.ts`:

- `Sales: 101` from `getSales`, `Visitors: 57` from `getVisitors` and `Stock: 12` from `getStock`
- The figures are live: every visit loads them again.
- The sources differ in speed. The heading arrives at once, and each figure appears as soon as its own source has answered, without waiting for a slower one. The page must not take longer than its slowest source.
- Any source can fail. Then its figure reads `Unavailable`, for example `Stock: Unavailable`, and the rest of the page is not affected.
- All of this must be part of the streamed HTML response, not fetched by the browser afterwards.

Finish when the production build passes.
