import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class AdminRepository {
  async dashboard() {
    const tables = ["products","categories","users","orders","coupons","pickup_slots"];
    const counts = {};
    for (const table of tables) {
      const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true });
      if (error) throw new AppError(error.message, 500);
      counts[table] = count || 0;
    }
    return counts;
  }

  async categories() {
    const { data, error } = await supabase.from("categories").select("*").order("name");
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async createCategory(name, description) {
    const { data, error } = await supabase.from("categories").insert({ name, description }).select().single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async coupons() {
    const { data, error } = await supabase.from("coupons").select("*").order("code");
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async createCoupon(payload) {
    const { data, error } = await supabase.from("coupons").insert(payload).select().single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async updateCoupon(id, payload) {
    const { data, error } = await supabase.from("coupons").update(payload).eq("id", id).select().single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async updateStock(id, stock, expectedStock) {
    let update = supabase.from("products")
      .update({ stock, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (expectedStock !== undefined) {
      update = update.eq("stock", expectedStock).eq("is_active", true);
    }

    const result = update.select();
    const { data, error } = await (expectedStock === undefined ? result.single() : result.maybeSingle());
    if (error) throw new AppError(error.message, 400);
    if (!data) {
      throw new AppError("Stock or availability changed. Review the current quantity before saving again.", 409);
    }
    return data;
  }
}
