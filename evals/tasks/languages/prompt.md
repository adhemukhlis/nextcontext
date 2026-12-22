Offer this site in English and Indonesian.

- The pages live at `/en`, `/id`, `/en/about` and `/id/about`.
- `/` and `/about` redirect to the language the browser prefers, and to English when it accepts neither. Quality values count: `en;q=0.5, id;q=0.9` means Indonesian.
- `<html lang>` matches the language of the page.
- Each page tells search engines about both versions with `hreflang` links that use absolute URLs on `https://shop.example`.
- All four pages are static. Do not add a package.

| English                        | Indonesian                        |
| ------------------------------ | --------------------------------- |
| Welcome to our shop            | Selamat datang di toko kami       |
| About us                       | Tentang kami                      |
| We build furniture in Bandung. | Kami membuat furnitur di Bandung. |

Finish when the production build passes.
