import { z } from "zod";
import { ProductService } from "../services/ProductService.js";
import { AppError } from "../utils/AppError.js";
import { success } from "../utils/apiResponse.js";

const service = new ProductService();
const idSchema = z.string().uuid();
const idsSchema = z.string().max(1850).transform(value => value.split(","))
  .pipe(z.array(idSchema).min(1).max(50));
const offsetSchema = z.coerce.number().int().nonnegative().max(2147483637);

export const reviewInput = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default("")
});

function read(schema, value, message) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new AppError(message, 422);
  return parsed.data;
}

export async function list(req, res, next) {
  try {
    const id = read(idSchema, req.params.id, "Invalid product ID.");
    const offset = read(offsetSchema, req.query.offset ?? 0, "Invalid review offset.");
    success(res, await service.reviews(id, offset));
  } catch (error) {
    next(error);
  }
}

export async function summaries(req, res, next) {
  try {
    const ids = read(idsSchema, req.query.ids, "Provide 1 to 50 product IDs.");
    success(res, await service.reviewSummaries([...new Set(ids)]));
  } catch (error) {
    next(error);
  }
}

export async function mine(req, res, next) {
  try {
    res.set("Cache-Control", "no-store");
    const id = read(idSchema, req.params.id, "Invalid product ID.");
    success(res, await service.customerReview(id, req.user.id));
  } catch (error) {
    next(error);
  }
}

export async function save(req, res, next) {
  try {
    const id = read(idSchema, req.params.id, "Invalid product ID.");
    success(res, await service.saveReview(id, req.user.id, req.body), "Review saved.");
  } catch (error) {
    next(error);
  }
}
