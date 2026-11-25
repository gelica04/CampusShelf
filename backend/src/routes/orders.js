import { Router } from "express";
import * as c from "../controllers/orderController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { buyNowSchema, checkoutSchema, statusSchema } from "../validators/schemas.js";
const r = Router();
r.post("/checkout", authenticate, requireRole("customer"), validate(checkoutSchema), c.checkout);
r.post("/buy-now", authenticate, requireRole("customer"), validate(buyNowSchema), c.buyNow);
r.post("/voucher-options", authenticate, requireRole("customer"),
  validate(checkoutSchema.pick({ items: true })), c.voucherOptions);
r.get("/mine", authenticate, requireRole("customer"), c.mine);
r.get("/:id", authenticate, c.get);
r.get("/", authenticate, requireRole("admin"), c.all);
r.patch("/:id/status", authenticate, requireRole("admin"), validate(statusSchema), c.status);
export default r;
