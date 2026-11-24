# Code Review

- No database credentials are hard-coded.
- Supabase service-role key is backend-only.
- Passwords are bcrypt hashes.
- JWT is required for protected endpoints.
- Admin routes are role protected.
- Request bodies are Zod validated.
- Responses use one consistent envelope.
- Server-side pricing is performed in PostgreSQL.
- Stock and pickup capacity are protected by row locks.
- Checkout uses an idempotency key.
- Maya final payment state comes from webhook/reconciliation, not browser redirects.
- Payment amount and PHP currency are reconciled.
- Payment event IDs are unique.
- AI output is allow-listed against database product IDs.
