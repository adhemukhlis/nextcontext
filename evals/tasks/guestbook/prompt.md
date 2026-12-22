Build a guestbook at `/guestbook`.

- It lists all entries with name and message, newest first, and has a form with the fields `name` and `message`.
- The name is required and has at most 40 characters. The message has 10 to 200 characters. For invalid input show `Enter a name of up to 40 characters` or `Write 10 to 200 characters` next to the field, and keep what was typed in both fields.
- After a valid submission, the very next visit by anyone shows the new entry.
- `src/lib/entries.ts` already exists and stands for a slow database. Ordinary visits must not query it.
- Everything, including the error messages, must also work when JavaScript is off.

Finish when the production build passes.
