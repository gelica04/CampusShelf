# Requirements Traceability

| Guide area | Backend evidence |
|---|---|
| Layered architecture | `src/config`, `routes`, `controllers`, `services`, `repositories`, `models`, `middleware`, `patterns`, `validators`, `utils` |
| Versioned API | `/api/v1` |
| Consistent responses | `src/utils/apiResponse.js` |
| Authentication | JWT + bcrypt |
| Authorization | `requireRole("admin")` |
| Catalog | products/category endpoints |
| Cart | `/api/v1/cart` |
| Checkout | atomic PostgreSQL RPC |
| Coupons | coupon data + server-side rules |
| Stock | row locking and atomic decrement |
| Idempotency | `orders.user_id + idempotency_key` |
| Maya | hosted checkout + webhook + reconciliation |
| AI | Gemini grounded catalog assistant |
| Level 3 | student discount + pickup slots |
| Patterns/OOP | Factory, Strategy, Facade, Observer, Proxy, inheritance, composition |
| Documentation | docs folder |
| API docs | `openapi.yaml` + Swagger |
| API collection | Postman collection |
| Seed | 20 products, 5 categories, 1 admin, 2 customers, 3 coupons |
| Tests | unit/smoke tests + test plan |
