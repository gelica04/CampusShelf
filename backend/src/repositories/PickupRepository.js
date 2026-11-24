import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class PickupRepository {
  async list() {
    const { data, error } = await supabase.from("pickup_slots")
      .select("*").eq("is_active", true).order("starts_at");
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async reserve(userId, slotId) {
    const { data, error } = await supabase.rpc("reserve_pickup_slot", {
      p_user_id: userId, p_slot_id: slotId
    });
    if (error) throw new AppError(error.message, 409, null, "PICKUP_SLOT_UNAVAILABLE");
    return data;
  }
}
