import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../middleware/auth.js";
import { FavoriteRepository } from "../repositories/FavoriteRepository.js";
import { AppError } from "../utils/AppError.js";
import { success } from "../utils/apiResponse.js";

const router = Router();
const favorites = new FavoriteRepository();
const productIdSchema = z.string().uuid();

router.use(authenticate, requireRole("customer"), (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.param("productId", (req, res, next, value) => {
  if (!productIdSchema.safeParse(value).success) return next(new AppError("Invalid product ID.", 422));
  next();
});

router.get("/", async (req, res) => {
  success(res, await favorites.list(req.user.id));
});

router.put("/:productId", async (req, res) => {
  success(res, await favorites.save(req.user.id, req.params.productId), "Added to favorites.");
});

router.delete("/:productId", async (req, res) => {
  await favorites.remove(req.user.id, req.params.productId);
  success(res, null, "Removed from favorites.");
});

export default router;
