import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export class OrderRepository {
  async checkout(userId, input) {
    const { data, error } = await supabase.rpc("create_order_atomic", {
      p_user_id: userId,
      p_items: input.items,
      p_coupon_code: input.couponCode || null,
      p_pickup_slot_id: input.pickupSlotId || null,
      p_idempotency_key: input.idempotencyKey
    });
    if (error) throw new AppError(error.message, 409, null, "CHECKOUT_FAILED");
    return data;
  }

  async getForUser(userId, orderId) {
    const { data, error } = await supabase.from("orders")
      .select("*, order_items(*, products(id,name,sku)), pickup_slots(*)")
      .eq("id", orderId).eq("user_id", userId).single();
    if (error) throw new AppError("Order not found.", 404);
    return data;
  }

  async mine(userId) {
    const { data, error } = await supabase.from("orders")
      .select("*, order_items(*, products(id,name,sku)), pickup_slots(*)")
      .eq("user_id", userId).order("created_at", { ascending: false });
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async all() {
    const { data, error } = await supabase.from("orders")
      .select("*, users(id,email,full_name,student_id), order_items(*, products(id,name,sku)), pickup_slots(*)")
      .order("created_at", { ascending: false });
    if (error) throw new AppError(error.message, 500);
    return data;
  }

  async setStatus(id, status, changedBy) {
    const { data, error } = await supabase.rpc("transition_order_status", {
      p_order_id: id, p_status: status, p_changed_by: changedBy
    });
    if (error) throw new AppError(error.message, 409, null, "ORDER_STATUS_FAILED");
    return data;
  }

  async setPaymentStatusByReference(reference, patch) {
    const { data: order, error: findError } = await supabase.from("orders")
      .select("*").eq("request_reference_number", reference).single();
    if (findError) throw new AppError("Order for payment reference not found.", 404, { reference });

    const { data, error } = await supabase.from("orders")
      .update(patch).eq("id", order.id).select().single();
    if (error) throw new AppError(error.message, 500);
    return { order, updated: data };
  }
}
