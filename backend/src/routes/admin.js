
import { Router } from "express";
import * as c from "../controllers/adminController.js";

import {
  authenticate,
  requireRole
} from "../middleware/auth.js";

import { validate } from "../middleware/validate.js";

import {
  couponSchema,
  couponPatchSchema,
  productSchema,
  productPatchSchema
} from "../validators/schemas.js";

import { z } from "zod";

const r = Router();

// Admin-only access
r.use(authenticate, requireRole("admin"));

// Dashboard
r.get("/dashboard", c.dashboard);

// Categories
r.get("/categories", c.categories);

r.post(
  "/categories",
  validate(
    z.object({
      name: z.string().min(2).max(100),
      description: z.string().max(500).optional()
    })
  ),
  c.createCategory
);

// Coupons
r.get("/coupons", c.coupons);

r.post(
  "/coupons",
  validate(couponSchema),
  c.createCoupon
);

r.patch(
  "/coupons/:id",
  validate(couponPatchSchema),
  c.updateCoupon
);

// Products
r.post(
  "/products",
  validate(productSchema),
  c.productCreate
);

r.patch(
  "/products/:id",
  validate(productPatchSchema),
  c.productUpdate
);

r.patch(
  "/products/:id/stock",
  validate(
    z.object({
      stock: z.number().int().nonnegative()
    })
  ),
  c.stock
);

r.delete(
  "/products/:id",
  c.productDelete
);

// Orders
r.get("/orders", c.ordersAll);

r.patch(
  "/orders/:id/status",
  validate(
    z.object({
      status: z.enum([
        "pending",
        "paid",
        "processing",
        "ready",
        "completed",
        "cancelled"
      ])
    })
  ),
  c.orderStatus
);

export default r;
