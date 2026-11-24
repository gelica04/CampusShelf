import { CartRepository } from "../repositories/CartRepository.js";
import { AppError } from "../utils/AppError.js";
import { supabase } from "../config/supabase.js";

const repo = new CartRepository();

export class CartService {
  async get(userId) { return repo.getCart(userId); }

  async setItem(userId, productId, quantity) {
    const { data: product, error } = await supabase.from("products")
      .select("id,stock,is_active,is_preorder").eq("id", productId).single();
    if (error || !product || !product.is_active) throw new AppError("Product unavailable.", 404);
    if (quantity > product.stock && !product.is_preorder) {
      throw new AppError("Quantity exceeds available stock.", 409, { available: product.stock }, "STOCK_LIMIT");
    }
    return repo.upsertItem(userId, productId, quantity);
  }

  async clear(userId) { return repo.clear(userId); }
}
