# Test Plan

| ID | Test | Expected |
|---|---|---|
| T01 | Health | 200 healthy |
| T02 | Register | Customer created |
| T03 | Login | JWT returned |
| T04 | Wrong password | 401 |
| T05 | Product search | Matching catalog records |
| T06 | Course-code filter | Only matching course codes |
| T07 | Add cart item | Cart updated |
| T08 | Exceed stock | Rejected |
| T09 | Valid coupon | Server-calculated discount |
| T10 | Verified student | Student discount applied |
| T11 | Unverified student | No student discount |
| T12 | Pickup slot capacity | Cannot exceed capacity |
| T13 | Duplicate idempotency key | Same order returned |
| T14 | Last-unit race | Only one checkout succeeds |
| T15 | Maya checkout | Hosted checkout URL returned |
| T16 | Maya success webhook | Paid only after validated event |
| T17 | Duplicate webhook | No second payment/order |
| T18 | Wrong amount webhook | Rejected |
| T19 | Wrong webhook source | Rejected when allowlist enabled |
| T20 | AI unknown ID | Unknown product discarded |
| T21 | AI outage | Safe fallback |
| T22 | Customer opens admin endpoint | 403 |
