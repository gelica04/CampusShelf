# CampusShelf — 3D Campus Bookstore Frontend

A distinct, responsive React + Vite storefront made for your existing **Express + Supabase + Maya Checkout + Gemini** campus bookstore backend. Uses layered CSS 3D book art, not a copy of the reference website.

## Open in VS Code (Windows)

1. Extract the ZIP and open the **`campus-bookstore-3d-frontend`** folder in VS Code (File → Open Folder).
2. Open the VS Code terminal (`Ctrl` + backtick).
3. Install dependencies:

   ```powershell
   npm.cmd install
   ```

4. Copy `.env.example` to `.env` and keep this value:

   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

   **IMPORTANT:** Only put `VITE_API_BASE_URL` in your frontend `.env`. Keep `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `MAYA_SECRET_KEY`, and `GEMINI_API_KEY` in the **backend** `.env` only.

5. Start your existing backend in a **separate** VS Code terminal (the original backend folder):

   ```powershell
   npm.cmd run dev
   ```

   If your backend defines only `start`, use `npm.cmd start` instead. It should serve `http://localhost:5000`.

6. Start the frontend in its VS Code terminal:

   ```powershell
   npm.cmd run dev
   ```

7. Open `http://localhost:5173`.

The `.cmd` form avoids the Windows PowerShell `npm.ps1` execution policy error you encountered. `npm install` also works in a terminal without that policy restriction.

## What's included

- Custom 3D-styled landing hero with mouse-responsive CSS book stack; no 3D API key needed.
- Searchable product catalog, categories, responsive product cards and original faux book-cover artwork.
- Login and registration with your backend JWT endpoint.
- Add to bag, change quantities, remove items, coupon input and optional pickup slot selection.
- Create order and redirect to **Maya sandbox checkout** via backend.
- Signed-in order history; admin counts and order-status management.
- Gemini-based catalog recommendations through the secured AI assistant endpoint.
- Empty/error states, accessibility labels, desktop/mobile layouts, reduced-motion support.

## API integration

Backend base: `http://localhost:5000/api/v1`

| Feature | API request |
| --- | --- |
| Catalog | `GET /products?limit=50` |
| Sign in | `POST /auth/login` |
| Sign up | `POST /auth/register` |
| Cart | `GET /cart`, `PATCH /cart/:productId`, `DELETE /cart` |
| Pickup slots | `GET /pickup/slots` |
| Place order | `POST /orders/checkout` |
| Maya redirect | `POST /payments/maya/checkout/:orderId` |
| Orders | `GET /orders/mine` |
| AI | `POST /ai/assistant` |
| Admin | `GET /admin/dashboard`, `GET /admin/orders`, `PATCH /admin/orders/:id/status` |

The frontend expects the backend response shape `{ "success": true, "data": ... }`, as shown in your Postman testing. The frontend sends JWT as `Authorization: Bearer <token>`.

**Live backend required:** When the API isn't running, the site shows 8 clearly labeled **preview** products so you can still view the design. Shopping is disabled in preview mode. When connected, it loads real Supabase products.

**Maya payment:** A successful redirect doesn't prove payment was settled. Your backend must verify Maya's status (reconciliation or verified webhook). The success/failure/cancel destination URLs in your *backend* `.env` currently point to `localhost:5173/payment/...`. This starter frontend doesn't yet define standalone payment-status pages; implement those routes and have them verify the order status before displaying a paid receipt. The existing order history remains available after you return to the site.

**Security:** Token is held in session storage in this prototype. For production, use an audited authentication design, HTTPS, secure handling of sessions, proper CSRF/CORS policy, payment webhook verification and server-enforced authorization. Never trust total prices or payment success based solely on browser state.

## Build

```powershell
npm.cmd run build
npm.cmd run preview
```

This is a working frontend starter, not a production deployment or a claim that every backend route/configuration matches without testing. The journals are editorial placeholder content, not real blog API posts.
