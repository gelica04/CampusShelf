import { ProductRepository } from "../repositories/ProductRepository.js";
import { ProductReviewRepository } from "../repositories/ProductReviewRepository.js";
import { AppError } from "../utils/AppError.js";

const repo = new ProductRepository();
const reviewRepo = new ProductReviewRepository();

async function requireActiveProduct(id) {
  const product = await repo.get(id);
  if (!product.is_active) throw new AppError("Product not found.", 404);
}

function mapProduct(input) {
  return {
    category_id: input.categoryId,
    name: input.name,
    description: input.description || "",
    price: input.price,
    stock: input.stock ?? 0,
    sku: input.sku,
    course_codes: (input.courseCodes || []).map(v => v.toUpperCase()),
    is_active: input.isActive ?? true,
    is_preorder: input.isPreorder ?? false,
    release_date: input.releaseDate || null
  };
}

export class ProductService {
  async list(query, admin = false) {
    return repo.list({ ...query, includeInactive: admin });
  }
  async get(id) { return repo.get(id); }
  async create(input) { return repo.create(mapProduct(input)); }
  async update(id, input) { return repo.update(id, mapProduct(input)); }
  async remove(id) { return repo.delete(id); }

  async reviewSummaries(productIds) {
    return reviewRepo.summaries(productIds);
  }

  async reviews(productId, offset) {
    await requireActiveProduct(productId);
    return reviewRepo.list(productId, offset);
  }

  async customerReview(productId, userId) {
    await requireActiveProduct(productId);
    return reviewRepo.forCustomer(productId, userId);
  }

  async saveReview(productId, userId, input) {
    await requireActiveProduct(productId);
    return reviewRepo.save(productId, userId, input);
  }
}
