import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

const publicFields = "id,rating,comment,created_at,updated_at";
const pageSize = 10;

function readResult({ data, error }) {
  if (error) {
    console.error("Product reviews database error:", error.code, error.message);
    throw new AppError("Product reviews are temporarily unavailable.", 503);
  }
  return data;
}

export class ProductReviewRepository {
  async list(productId, offset) {
    const results = readResult(await supabase.from("product_reviews")
      .select(publicFields)
      .eq("product_id", productId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize));

    return {
      reviews: results.slice(0, pageSize),
      previousOffset: offset > 0 ? Math.max(0, offset - pageSize) : null,
      nextOffset: results.length > pageSize ? offset + pageSize : null
    };
  }

  async summaries(productIds) {
    return readResult(await supabase.rpc("product_review_summaries", {
      p_product_ids: productIds
    }));
  }

  async forCustomer(productId, userId) {
    return readResult(await supabase.from("product_reviews")
      .select(publicFields)
      .eq("product_id", productId)
      .eq("user_id", userId)
      .maybeSingle());
  }

  async save(productId, userId, { rating, comment }) {
    return readResult(await supabase.from("product_reviews")
      .upsert({
        product_id: productId,
        user_id: userId,
        rating,
        comment,
        updated_at: new Date().toISOString()
      }, { onConflict: "product_id,user_id" })
      .select(publicFields)
      .single());
  }
}
