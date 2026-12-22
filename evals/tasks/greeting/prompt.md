The header of every page must greet the visitor.

- The cookie `session` holds a session ID. `findName` in `src/lib/users.ts` turns it into a name; it is slow. Show `Hi, Ana` for a valid session.
- Without a valid session, show a link `Sign in` to `/login`. Create `/login` as a page with the heading `Sign in`; the form comes later.
- The rest of the page must not wait for the greeting. The product list on `/` is prerendered today and has to stay that way: it arrives at once, and visits do not query the database.
- Never show one visitor the name of another.

Finish when the production build passes.
