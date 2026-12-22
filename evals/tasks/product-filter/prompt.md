Build a filterable product list at `/products`.

- It shows 10 products per page. `?category=lighting` shows one category and `?page=2` the second page; both can be combined. The categories are `lighting`, `seating` and `storage`.
- Show `Page 1 of 3` for the current result, and links `Next` and `Previous` where such a page exists. They keep the category.
- Treat an unknown category as no category, and a missing, broken, repeated or out-of-range page as page 1. No URL may cause an error.
- The heading `Products` and the category links are the same for everyone. They must be prerendered and arrive at once.
- `src/lib/products.ts` already exists and stands for a slow database. The products change about once a day, so repeated visits to the same URL must not query it again.

Finish when the production build passes.
