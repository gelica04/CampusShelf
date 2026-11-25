import { AdminRepository } from "../repositories/AdminRepository.js";
const repo = new AdminRepository();
export class AdminService {
  async dashboard() { return repo.dashboard(); }
  async categories() { return repo.categories(); }
  async createCategory(input) { return repo.createCategory(input.name, input.description || ""); }
  async coupons() { return repo.coupons(); }
  async createCoupon(input) {
    return repo.createCoupon({
      code: input.code.toUpperCase(),
      discount_percent: input.discountPercent ?? null,
      discount_amount: input.discountAmount ?? null,
      min_order_amount: input.minOrderAmount,
      max_uses: input.maxUses ?? null,
      expires_at: input.expiresAt ?? null,
      is_active: input.isActive
    });
  }
  async updateCoupon(id, input) {
    const patch = {};
    if (input.discountPercent !== undefined) patch.discount_percent = input.discountPercent;
    if (input.discountAmount !== undefined) patch.discount_amount = input.discountAmount;
    if (input.minOrderAmount !== undefined) patch.min_order_amount = input.minOrderAmount;
    if (input.maxUses !== undefined) patch.max_uses = input.maxUses;
    if (input.expiresAt !== undefined) patch.expires_at = input.expiresAt;
    if (input.isActive !== undefined) patch.is_active = input.isActive;
    return repo.updateCoupon(id, patch);
  }
  async stock(id, stock, expectedStock) {
    return repo.updateStock(id, stock, expectedStock);
  }
}
