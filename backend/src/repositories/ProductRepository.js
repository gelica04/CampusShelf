import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class ProductRepository {
  async list({ q, categoryId, courseCode, limit = 50, offset = 0, includeInactive = false } = {}) {
    let query = supabase.from("products")
      .select("*, categories(id,name)")
      .range(offset, offset + limit - 1)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

    if (!includeInactive) query = query.eq("is_active", true);
    if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
    if (categoryId) query = query.eq("category_id", categoryId);
    if (courseCode) query = query.contains("course_codes", [courseCode.toUpperCase()]);

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async get(id) {
    const { data, error } = await supabase.from("products")
      .select("*, categories(id,name)")
      .eq("id", id).single();
    if (error) throw new AppError("Product not found.", 404);
    return data;
  }

  async create(payload) {
    const { data, error } = await supabase.from("products").insert(payload).select().single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async update(id, payload) {
    const { data, error } = await supabase.from("products").update(payload).eq("id", id).select().single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async delete(id) {
    const { error } = await supabase.from("products").update({ is_active: false }).eq("id", id);
    if (error) throw new AppError(error.message, 400);
    return true;
  }
}
