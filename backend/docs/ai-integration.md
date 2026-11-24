# AI Product Discovery Assistant

Provider: Google Gemini.

Endpoint:
`POST /api/v1/ai/assistant`

The backend:
1. Retrieves real active products from Supabase.
2. Optionally filters by course code.
3. Sends a compact catalog plus the customer request to Gemini.
4. Requires JSON product IDs.
5. Validates every returned ID against the same server-side catalog.
6. Discards unknown IDs.
7. Never trusts AI-generated price, stock or product identity.
8. Uses a safe catalog fallback when Gemini is unavailable, malformed, or times out.
9. Limits customer input length and tells the model to ignore prompt-injection instructions inside customer text.

The Gemini API key is backend-only.
