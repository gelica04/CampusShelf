import { VoucherRepository } from "../repositories/VoucherRepository.js";
import { AppError } from "../utils/AppError.js";
import { fromCents, toCents } from "../utils/money.js";

const repo = new VoucherRepository();
// create_order_atomic applies a 10% verified-student discount after the voucher.
const studentDiscountBasisPoints = 1000;

function percentOf(cents, basisPoints) {
  return Number((BigInt(cents) * BigInt(basisPoints) + 5000n) / 10000n);
}

function quote(subtotal, voucherDiscount, studentVerified) {
  const afterVoucher = subtotal - voucherDiscount;
  const studentDiscount = studentVerified ? percentOf(afterVoucher, studentDiscountBasisPoints) : 0;
  return {
    subtotal: fromCents(subtotal),
    voucherDiscount: fromCents(voucherDiscount),
    studentDiscount: fromCents(studentDiscount),
    total: fromCents(afterVoucher - studentDiscount)
  };
}

export class VoucherService {
  async options(items, studentVerified) {
    const ids = [...new Set(items.map(item => item.productId))];
    const [prices, coupons] = await Promise.all([repo.productPrices(ids), repo.activeCoupons()]);
    if (prices.size !== ids.length) throw new AppError("A book in this checkout is unavailable.", 409);

    const subtotal = items.reduce((sum, item) => sum + toCents(prices.get(item.productId)) * item.quantity, 0);
    if (!Number.isSafeInteger(subtotal)) throw new AppError("The checkout subtotal is too large.", 422);

    const now = Date.now();
    const vouchers = coupons.filter(coupon =>
      (coupon.expires_at === null || new Date(coupon.expires_at).getTime() > now)
      && (coupon.max_uses === null || coupon.used_count < coupon.max_uses))
      .map(coupon => {
        const minimum = toCents(coupon.min_order_amount);
        const eligible = subtotal >= minimum;
        const discount = Math.min(subtotal, coupon.discount_percent === null
          ? toCents(coupon.discount_amount)
          : percentOf(subtotal, toCents(coupon.discount_percent)));
        return {
          code: coupon.code,
          percentOff: coupon.discount_percent,
          amountOff: coupon.discount_percent === null ? coupon.discount_amount : null,
          minimumOrder: fromCents(minimum),
          expiresAt: coupon.expires_at,
          eligible,
          amountToQualify: fromCents(Math.max(0, minimum - subtotal)),
          quote: eligible ? quote(subtotal, discount, studentVerified) : null
        };
      });

    return { standard: quote(subtotal, 0, studentVerified), vouchers };
  }
}
