This app was written for an older version of Next.js, and its production build now fails. Bring it to the current conventions without changing what it does.

- `/news` and the known `/news/<id>` pages are static. Visits do not query the database, and an unknown ID answers with HTTP status 404.
- `POST /api/refresh` answers 204, and the very next visit to `/news` shows fresh news.
- `/status` shows the current time of every request.
- `/admin` redirects to `/login` unless the cookie `admin` is `1`.

Keep `cacheComponents: true`. No deprecated or legacy API may remain. Finish when the production build passes.
