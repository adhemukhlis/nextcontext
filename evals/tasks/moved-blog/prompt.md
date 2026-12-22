Move the blog of this shop from `/blog` to `/articles` without losing its place in search results.

- `/articles` and `/articles/<slug>` show what `/blog` and `/blog/<slug>` show today. They stay static.
- Every old URL redirects permanently to its new one and keeps its query string.
- An article that does not exist answers with HTTP status 404, not 200.
- The site is `https://shop.example`. Every article has a canonical URL, an Open Graph title, and its own Open Graph image: a generated PNG of 1200 by 630 pixels that shows the article title.
- `/sitemap.xml` lists the home page, `/articles` and every article.

Finish when the production build passes.
