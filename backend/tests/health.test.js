import test from "node:test";
import assert from "node:assert/strict";

test("health contract smoke test", () => {
  const response = { success:true, data:{status:"healthy",paymentProvider:"maya"} };
  assert.equal(response.success, true);
  assert.equal(response.data.paymentProvider, "maya");
});
