# Maya / PayMaya Payment Integration

The project uses **Maya Checkout (PayMaya/Maya)** in Sandbox, not PayMongo.

## Flow
1. Customer completes server-side checkout.
2. Backend creates an order with `payment_status=unpaid`.
3. Backend calls Maya Checkout `POST /checkout/v1/checkouts`.
4. Maya returns `checkoutId` and `redirectUrl`.
5. Frontend redirects the customer to the Maya-hosted page.
6. Maya sends a webhook such as `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, or `PAYMENT_EXPIRED`.
7. Backend validates the webhook source, event ID, order reference, amount and currency.
8. Only verified `PAYMENT_SUCCESS` changes the order to paid.
9. Duplicate webhook IDs are ignored.
10. Admin can use the reconciliation endpoint to retrieve the payment from Maya if a webhook was missed.

## Credentials
- Create Checkout uses the Maya Public API Key with Basic Authentication.
- Payment retrieval uses the Maya Secret API Key.
- Never put either secret key in frontend code.

## Sandbox
`https://pg-sandbox.paymaya.com`

## Webhook security
Maya's current Checkout webhook guide documents restricting webhook traffic to Maya's official IP addresses. This implementation therefore uses an IP allowlist rather than inventing an HMAC signature scheme. For local development, `MAYA_ALLOW_ANY_WEBHOOK_IP=true` may be used temporarily; set it to false for a deployed environment and use the official Sandbox/Production IPs.

## Recovery
Maya documents payment retrieval APIs as a fallback when webhook delivery fails. The backend exposes:
`POST /api/v1/payments/maya/reconcile/:orderId`

This is admin-only.
