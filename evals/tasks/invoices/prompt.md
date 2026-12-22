Build the invoice page of this shop.

- `/invoices/<id>` shows the invoice ID, the amount as `$450`, and the status `Open` or `Paid`.
- While the invoice is open, the page has a button `Mark as paid`. After pressing it, the page shows `Paid`. The button must also work before the JavaScript bundles have loaded.
- Only the owner may see or change an invoice. Everyone else, signed in or not, gets the not-found page, and nothing about the invoice reaches their browser.
- `src/lib/invoices.ts` and `src/lib/session.ts` already exist. Do not cache invoices.

Finish when the production build passes.
