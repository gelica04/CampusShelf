# Campus Bookstore Backend — Complete Supabase + Maya Version

ITPE101 Final Project — Campus Bookstore App.

## Stack
- Node.js 20+
- Express.js
- Supabase PostgreSQL
- JWT + bcrypt
- Maya Checkout / PayMaya Sandbox
- Google Gemini
- Swagger/OpenAPI
- Postman

## Architecture
`routes -> controllers -> services -> repositories -> Supabase`

External providers are isolated in provider/service adapters.

## 1. Install

Open Command Prompt inside this `backend` folder:

```text
npm install
```

## 2. Create `.env`

Copy `.env.example` to `.env`.

Required first:
```text
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_SECRET=
```

For Maya:
```text
MAYA_PUBLIC_KEY=
MAYA_SECRET_KEY=
```

For AI:
```text
GEMINI_API_KEY=
```

Do not place secret keys in the React frontend.

## 3. Supabase

Open Supabase SQL Editor and run:

`supabase/schema.sql`

Then:

```text
npm run seed
```

Seed data:
- 20 products
- 5 categories
- 1 admin
- 2 customers
- 3 coupons
- pickup slots

Development accounts:
- admin@campusbookstore.test / Admin@12345
- student1@campusbookstore.test / Student@12345
- student2@campusbookstore.test / Student@12345

## 4. Run

```text
npm start
```

Health:
`http://localhost:5000/api/v1/health`

Swagger:
`http://localhost:5000/docs`

## 5. Maya / PayMaya

This version uses Maya Checkout in Sandbox.

Sandbox API host:
`https://pg-sandbox.paymaya.com`

The backend creates a hosted checkout and returns Maya's `redirectUrl`.

The final order payment state is updated from Maya webhook events, not from the browser redirect.

For local webhook testing, Maya requires an HTTPS-accessible webhook endpoint. A tunnel may be used for development. Before deployment, use Maya's official webhook IP allowlist.

## 6. Main endpoints

Authentication:
- POST `/api/v1/auth/register`
- POST `/api/v1/auth/login`

Catalog:
- GET `/api/v1/products`
- GET `/api/v1/products/:id`

Cart:
- GET `/api/v1/cart`
- PATCH `/api/v1/cart/:productId`
- DELETE `/api/v1/cart`

Orders:
- POST `/api/v1/orders/checkout`
- GET `/api/v1/orders/mine`
- GET `/api/v1/orders/:id`

Campus:
- GET `/api/v1/pickup/slots`
- POST `/api/v1/pickup/reserve`
- GET `/api/v1/products?courseCode=IT01`

Admin:
- GET `/api/v1/admin/dashboard`
- POST/PATCH/DELETE `/api/v1/admin/products...`
- GET/POST/PATCH `/api/v1/admin/coupons...`
- PATCH `/api/v1/admin/products/:id/stock`
- GET/PATCH `/api/v1/admin/orders...`

AI:
- POST `/api/v1/ai/assistant`

Maya:
- POST `/api/v1/payments/maya/checkout/:orderId`
- POST `/api/v1/payments/maya/webhook`
- POST `/api/v1/payments/maya/reconcile/:orderId`

## 7. Tests

```text
npm test
npm run check
```

## Important final-project note

The source code is prepared to satisfy the backend requirements, but your final defense still requires real environment configuration and execution:
- run the Supabase SQL successfully
- seed and verify the data
- use Maya Sandbox credentials
- expose/register an HTTPS webhook for live webhook testing
- configure Gemini for the AI demo
- execute and document the test plan
- connect the React frontend
- deploy if required by your instructor
