import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class CartRepository {
  async getCart(userId) {
    const { data: cart, error } = await supabase.from("carts").select("*").eq("user_id", userId).single();
    if (error) throw new AppError("Cart not found.", 404);
    const { data: items, error: itemError } = await supabase.from("cart_items")
      .select("id,quantity,product_id,products(id,name,price,stock,is_active,course_codes)")
      .eq("cart_id", cart.id);
    if (itemError) throw new AppError(itemError.message, 500);
    return { ...cart, items };
  }

  async ensureCart(userId) {
    const { data: existing } = await supabase.from("carts").select("*").eq("user_id", userId).maybeSingle();
    if (existing) return existing;
    const { data, error } = await supabase.from("carts").insert({ user_id: userId }).select().single();
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async upsertItem(userId, productId, quantity) {
    const cart = await this.ensureCart(userId);
    if (quantity === 0) {
      await supabase.from("cart_items").delete().eq("cart_id", cart.id).eq("product_id", productId);
    } else {
      const { error } = await supabase.from("cart_items")
        .upsert({ cart_id: cart.id, product_id: productId, quantity }, { onConflict: "cart_id,product_id" });
      if (error) throw new AppError(error.message, 400);
    }
    return this.getCart(userId);
  }

  async clear(userId) {
    const cart = await this.ensureCart(userId);
    const { error } = await supabase.from("cart_items").delete().eq("cart_id", cart.id);
    if (error) throw new AppError(error.message, 500);
    return this.getCart(userId);
  }
}
