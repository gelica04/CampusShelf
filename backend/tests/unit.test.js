
import test from "node:test";
import assert from "node:assert/strict";

import {
  DiscountStrategy,
  StudentDiscountStrategy,
  CouponDiscountStrategy
} from "../src/patterns/Strategy.js";

test("abstract strategy cannot be instantiated", () => {
  assert.throws(
    () => new DiscountStrategy(),
    /abstract/
  );
});

test("polymorphism works with different strategies", () => {
  const strategies = [
    new StudentDiscountStrategy(10),
    new CouponDiscountStrategy()
  ];

  const contexts = [
    true,
    { discount_percent: 20 }
  ];

  const results = strategies.map((strategy, index) => ({
    applicable: strategy.isApplicable(contexts[index]),
    discount: strategy.calculate(100, contexts[index])
  }));

  assert.deepEqual(results, [
    { applicable: true, discount: 10 },
    { applicable: true, discount: 20 }
  ]);
});

test("verified student discount", () => {
  const strategy = new StudentDiscountStrategy(10);

  assert.equal(strategy.calculate(1000, true), 100);
  assert.equal(strategy.calculate(1000, false), 0);
});

test("percentage coupon discount", () => {
  const strategy = new CouponDiscountStrategy();

  assert.equal(
    strategy.calculate(1000, {
      discount_percent: 10
    }),
    100
  );
});

test("fixed discount cannot exceed subtotal", () => {
  const strategy = new CouponDiscountStrategy();

  assert.equal(
    strategy.calculate(100, {
      discount_amount: 200
    }),
    100
  );
});
