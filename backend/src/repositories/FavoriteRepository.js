import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

const pageSize = 200;

function readResult({ data, error }) {
  if (error) {
    console.error("Favorites database error:", error.code, error.message);
    throw new AppError("Favorites are temporarily unavailable.", 503);
  }
  return data;
}

export class FavoriteRepository {
  async list(userId) {
    const products = new Map();
    for (let offset = 0; ; offset += pageSize) {
      const rows = readResult(await supabase.from("product_favorites")
        .select("product_id, products!inner(*, categories(id,name))")
        .eq("user_id", userId)
        .eq("products.is_active", true)
        .order("created_at", { ascending: false })
        .order("product_id", { ascending: false })
        .range(offset, offset + pageSize - 1));

      const previousCount = products.size;
      rows.forEach(row => products.set(row.product_id, row.products));
      if (rows.length < pageSize || products.size === previousCount) {
        return [...products.values()];
      }
    }
  }

  async save(userId, productId) {
    const product = readResult(await supabase.from("products")
      .select("*, categories(id,name)")
      .eq("id", productId)
      .eq("is_active", true)
      .maybeSingle());

    if (!product) throw new AppError("This book is unavailable.", 404);

    readResult(await supabase.from("product_favorites").upsert({
      user_id: userId,
      product_id: productId
    }, { onConflict: "user_id,product_id", ignoreDuplicates: true }));

    return product;
  }

  async remove(userId, productId) {
    readResult(await supabase.from("product_favorites").delete()
      .eq("user_id", userId)
      .eq("product_id", productId));
  }
}
