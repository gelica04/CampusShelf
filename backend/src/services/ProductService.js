import { ProductRepository } from "../repositories/ProductRepository.js";
const repo = new ProductRepository();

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
}
