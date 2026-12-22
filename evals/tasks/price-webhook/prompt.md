Build the product catalog of this shop.

- `/products` lists every product with its name and price, and links to its page.
- `/products/<slug>` shows one product with its name and price. An unknown slug shows a not-found page.
- Prices are shown as a dollar sign and the number, for example `$120`.
- `src/lib/products.ts` already exists and stands for a slow database. Visitors must not wait for it, and ordinary visits must not query it.
- The warehouse system changes prices by sending `PATCH /api/products/<slug>` with the JSON body `{"price": 99}` and the header `Authorization: Bearer <token>`. The token is in the environment variable `CATALOG_TOKEN`. Answer 204 on success, 401 without the right token, 400 for an invalid body and 404 for an unknown product.
- Right after a successful change, the very next visit to the list and to the product page must show the new price.

Finish when the production build passes.
