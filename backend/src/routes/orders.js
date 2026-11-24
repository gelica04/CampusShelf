import { Router } from "express";
import * as c from "../controllers/orderController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { checkoutSchema, statusSchema } from "../validators/schemas.js";

const r = Router();

// Only customers can place orders
r.post(
  "/checkout",
  authenticate,
  requireRole("customer"),
  validate(checkoutSchema),
  c.checkout
);

// Only customers can view their own orders
r.get("/mine", authenticate, requireRole("customer"), c.mine);

// Get order details
r.get("/:id", authenticate, c.get);

// Only admins can view all orders
r.get("/", authenticate, requireRole("admin"), c.all);

// Only admins can update order status
r.patch(
  "/:id/status",
  authenticate,
  requireRole("admin"),
  validate(statusSchema),
  c.status
);

export default r;