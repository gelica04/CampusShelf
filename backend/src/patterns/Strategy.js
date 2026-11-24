export class DiscountStrategy {
  constructor() {
    if (new.target === DiscountStrategy) {
      throw new TypeError(
        "DiscountStrategy is abstract and cannot be instantiated."
      );
    }
  }

  isApplicable() {
    throw new Error("Subclass must implement isApplicable().");
  }

  calculate() {
    throw new Error("Subclass must implement calculate().");
  }
}

export class CouponDiscountStrategy extends DiscountStrategy {
  isApplicable(coupon) {
    return Boolean(coupon);
  }

  calculate(subtotal, coupon) {
    if (!this.isApplicable(coupon)) return 0;

    if (coupon.discount_percent != null) {
      return Math.min(
        subtotal,
        subtotal * Number(coupon.discount_percent) / 100
      );
    }

    return Math.min(
      subtotal,
      Number(coupon.discount_amount || 0)
    );
  }
}

export class StudentDiscountStrategy extends DiscountStrategy {
  constructor(percent) {
    super();
    this.percent = percent;
  }

  isApplicable(studentVerified) {
    return Boolean(studentVerified);
  }

  calculate(subtotal, studentVerified) {
    if (!this.isApplicable(studentVerified)) return 0;

    return Math.min(
      subtotal,
      subtotal * this.percent / 100
    );
  }
}