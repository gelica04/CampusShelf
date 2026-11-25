import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

const productBatchSize = 50;
const couponPageSize = 200;

function read({ data, error }) {
  if (error) {
    console.error("Voucher lookup error:", error.code, error.message);
    throw new AppError("Voucher options are temporarily unavailable.", 503);
  }
  return data;
}

export class VoucherRepository {
  async productPrices(ids) {
    const prices = new Map();
    for (let offset = 0; offset < ids.length; offset += productBatchSize) {
      const products = read(await supabase.from("products").select("id,price")
        .eq("is_active", true).in("id", ids.slice(offset, offset + productBatchSize)));
      for (const product of products) prices.set(product.id, product.price);
    }
    return prices;
  }

  async activeCoupons() {
    const coupons = new Map();
    for (let offset = 0; ; offset += couponPageSize) {
      const page = read(await supabase.from("coupons")
        .select("code,discount_percent,discount_amount,min_order_amount,expires_at,max_uses,used_count")
        .eq("is_active", true)
        .order("code")
        .range(offset, offset + couponPageSize - 1));
      const previousCount = coupons.size;
      for (const coupon of page) coupons.set(coupon.code, coupon);
      if (page.length < couponPageSize || previousCount === coupons.size) return [...coupons.values()];
    }
  }
}
