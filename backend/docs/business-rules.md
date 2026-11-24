# Campus Bookstore Business Rules

## Level 3 Feature 1 — Verified Student Discount
- Data rule: `users.student_verified` must be true.
- Server rule: checkout applies a 10% student discount after coupon discount.
- Endpoint: `POST /api/v1/orders/checkout`.
- The client cannot submit its own discount amount.
- The database function calculates the discount.
- Test: verified student receives the discount; unverified student does not.

## Level 3 Feature 2 — Campus Pickup Slots
- Data rule: each pickup slot has `capacity` and `reserved_count`.
- Server rule: a slot cannot be reserved when inactive, started, or full.
- Endpoints: `GET /api/v1/pickup/slots`, `POST /api/v1/pickup/reserve`.
- Checkout can attach a pickup slot and atomically increments capacity.
- The database row is locked during reservation.
- Test: two concurrent reservations cannot exceed capacity.

## Academic Course Discovery
- Products have `course_codes`.
- Endpoint: `GET /api/v1/products?courseCode=IT01`.
- Only matching active catalog records are returned.

## Checkout
- Prices come from the database, never from the frontend.
- Stock is locked during checkout.
- Idempotency prevents duplicate orders from repeated requests.
- Coupon limits and expiry are enforced by the database function.

## Payment
- Maya Checkout is used in Sandbox.
- The order remains unpaid until a verified payment event is processed.
- Maya `PAYMENT_SUCCESS` must match the order reference, amount and PHP currency.
- Duplicate webhook event IDs are ignored.
- Maya documentation recommends webhooks as the source of final payment status; retrieval is used for recovery/reconciliation.
