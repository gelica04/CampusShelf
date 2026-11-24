import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class UserRepository {
  async findByEmail(email) {
    const { data, error } = await supabase.from("users").select("*").eq("email", email.toLowerCase()).maybeSingle();
    if (error) throw new AppError(error.message, 500);
    return data;
  }
  async findById(id) {
    const { data, error } = await supabase.from("users").select("*").eq("id", id).single();
    if (error) throw new AppError("User not found.", 404);
    return data;
  }
}
