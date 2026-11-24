import { Router } from "express";
import * as c from "../controllers/cartController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { cartUpdateSchema } from "../validators/schemas.js";

const r = Router();

// Customers only
r.get(
  "/",
  authenticate,
  requireRole("customer"),
  c.get
);

r.patch(
  "/:productId",
  authenticate,
  requireRole("customer"),
  validate(cartUpdateSchema),
  c.setItem
);

r.delete(
  "/",
  authenticate,
  requireRole("customer"),
  c.clear
);

export default r;