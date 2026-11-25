import { Router } from "express";
import * as c from "../controllers/productController.js";
import * as reviews from "../controllers/productReviewController.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { productSchema, productPatchSchema } from "../validators/schemas.js";
const r = Router();
r.get("/", c.list);
r.get("/review-summaries", reviews.summaries);
r.get("/:id/reviews", reviews.list);
// The storefront service worker caches public product GETs. Keep the private editor read out of that cache.
r.post("/:id/reviews/mine", authenticate, requireRole("customer"), reviews.mine);
r.put("/:id/reviews/mine", authenticate, requireRole("customer"), validate(reviews.reviewInput), reviews.save);
r.get("/:id", c.get);
r.post("/", authenticate, requireRole("admin"), validate(productSchema), c.create);
r.patch("/:id", authenticate, requireRole("admin"), validate(productPatchSchema), c.update);
r.delete("/:id", authenticate, requireRole("admin"), c.remove);
export default r;
