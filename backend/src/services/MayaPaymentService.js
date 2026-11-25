import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";
import { fetchJson } from "../utils/http.js";
import { toCents } from "../utils/money.js";

const checkoutStatuses = new Set(["unpaid", "failed", "expired"]);
const unsuccessfulStatuses = new Map([
  ["PAYMENT_FAILED", "failed"],
  ["CHECKOUT_FAILED", "failed"],
  ["PAYMENT_EXPIRED", "expired"],
  ["CHECKOUT_DROPOUT", "expired"],
  ["PAYMENT_CANCELLED", "expired"],
  ["CHECKOUT_CANCELLED", "expired"]
]);

function basicAuth(key) {
  return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
}

function redirectFor(url, orderId) {
  const target = new URL(url);
  target.searchParams.set("orderId", orderId);
  return target.toString();
}

export class MayaPaymentService {
  ensureConfigured() {
    if (!env.mayaPublicKey || !env.mayaSecretKey) {
      throw new AppError("Maya Sandbox keys are not configured.", 503, null, "MAYA_NOT_CONFIGURED");
    }
  }

  async createCheckout(order) {
    this.ensureConfigured();
    if (order.status !== "pending" || !checkoutStatuses.has(order.payment_status)) {
      throw new AppError("This order is not eligible for another payment attempt. Check its latest status.", 409);
    }

    const reference = randomUUID();
    const payload = {
      totalAmount: { value: Number(order.total).toFixed(2), currency: env.currency },
      items: (order.order_items || []).map(item => ({
        name: item.products?.name || "Campus Bookstore item",
        quantity: String(item.quantity),
        amount: { value: Number(item.unit_price).toFixed(2), currency: env.currency },
        totalAmount: { value: (Number(item.unit_price) * Number(item.quantity)).toFixed(2), currency: env.currency },
        code: item.products?.sku || item.product_id
      })),
      redirectUrl: {
        success: redirectFor(env.mayaSuccessUrl, order.id),
        failure: redirectFor(env.mayaFailureUrl, order.id),
        cancel: redirectFor(env.mayaCancelUrl, order.id)
      },
      requestReferenceNumber: reference,
      metadata: { orderId: order.id, source: "campus-bookstore" }
    };

    const { response, body } = await fetchJson(
      `${env.mayaBaseUrl}/checkout/v1/checkouts`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
          authorization: basicAuth(env.mayaPublicKey),
          "content-type": "application/json"
        },
        body: JSON.stringify(payload)
      },
      15000
    );

    if (!response.ok) {
      throw new AppError(body?.message || body?.errors?.[0]?.message || "Maya checkout creation failed.", 502, body, "MAYA_CREATE_FAILED");
    }

    const checkoutId = body?.checkoutId || body?.id;
    const redirectUrl = body?.redirectUrl;
    if (!checkoutId || !redirectUrl) throw new AppError("Maya returned an incomplete checkout response.", 502, null, "MAYA_INVALID_RESPONSE");

    // Only the request that saves its payment ID can return a usable checkout link.
    const update = supabase.from("orders").update({
      payment_provider: "maya",
      payment_reference: checkoutId,
      payment_status: "pending"
    }).eq("id", order.id).eq("status", "pending").eq("payment_status", order.payment_status);

    const { data, error } = await (order.payment_reference
      ? update.eq("payment_reference", order.payment_reference)
      : update.is("payment_reference", null)).select("id").maybeSingle();
    if (error) throw new AppError(error.message, 500);
    if (!data) throw new AppError("The order changed while checkout was opening. Check its latest status.", 409);

    return { checkoutId, redirectUrl, requestReferenceNumber: reference };
  }

  async retrievePayment(paymentId) {
    this.ensureConfigured();
    const { response, body } = await fetchJson(
      `${env.mayaBaseUrl}/payments/v1/payments/${encodeURIComponent(paymentId)}`,
      { headers: { accept: "application/json", authorization: basicAuth(env.mayaSecretKey) } },
      15000
    );
    if (!response.ok) throw new AppError(body?.message || "Maya payment retrieval failed.", 502, body, "MAYA_RETRIEVE_FAILED");
    return body;
  }

  async applyPaymentStatus(order, paymentStatus, amount, currency) {
    const paid = paymentStatus === "PAYMENT_SUCCESS" || paymentStatus === "CHECKOUT_SUCCESS";
    const nextStatus = paid ? "paid" : unsuccessfulStatuses.get(paymentStatus);
    if (!nextStatus || order.payment_status === "paid") return;

    if (paid && (!Number.isFinite(amount) || currency !== env.currency || Math.round(amount * 100) !== toCents(order.total))) {
      throw new AppError("Maya payment amount/currency does not match the order.", 409, null, "PAYMENT_RECONCILIATION_FAILED");
    }

    const changes = { payment_status: nextStatus };
    if (paid) {
      changes.paid_at = new Date().toISOString();
      if (order.status === "pending") changes.status = "paid";
    }

    const update = supabase.from("orders").update(changes)
      .eq("id", order.id).eq("payment_reference", order.payment_reference);
    const { data, error } = await (paid
      ? update.eq("status", order.status).neq("payment_status", "paid")
      : update.eq("payment_status", "pending")).select("id").maybeSingle();
    if (error) throw new AppError(error.message, 500);

    if (paid && !data) {
      const { data: current, error: readError } = await supabase.from("orders").select("payment_reference,payment_status")
        .eq("id", order.id).maybeSingle();
      if (readError) throw new AppError(readError.message, 500);
      if (current?.payment_reference === order.payment_reference && current.payment_status !== "paid") {
        throw new AppError("Order changed while confirming payment. Retry this update.", 503);
      }
    }
  }

  async processWebhook(payload) {
    const eventId = payload?.id;
    const reference = payload?.requestReferenceNumber;
    const paymentStatus = payload?.paymentStatus || payload?.status;
    if (!eventId || !reference) throw new AppError("Maya webhook is missing id or requestReferenceNumber.", 422, null, "MAYA_WEBHOOK_INVALID");

    // Maya's checkoutId is the payment ID. An earlier attempt cannot change the current one.
    const { data: order, error: orderError } = await supabase.from("orders")
      .select("*").eq("payment_reference", eventId).maybeSingle();
    if (orderError) throw new AppError(orderError.message, 500);
    if (!order) return { ignored: true, eventId };

    // When the webhook IP check is bypassed for local testing, verify the event with Maya.
    const payment = env.mayaAllowAnyWebhookIp ? await this.retrievePayment(eventId) : payload;
    const verifiedStatus = payment.paymentStatus || payment.status;
    const amount = Number(payment.amount ?? payment.totalAmount?.amount ?? payment.totalAmount?.value);
    const currency = payment.currency || payment.totalAmount?.currency;
    await this.applyPaymentStatus(order, verifiedStatus, amount, currency);

    // Store the event only after the order update so a replay can recover a write failure.
    const { error: insertError } = await supabase.from("payment_events").insert({
      provider: "maya",
      event_id: `${eventId}:${paymentStatus || "UNKNOWN"}`,
      request_reference_number: reference,
      event_type: paymentStatus || "UNKNOWN",
      payload
    });
    if (insertError?.code === "23505") return { duplicate: true, eventId };
    if (insertError) throw new AppError(insertError.message, 500);

    return { duplicate: false, eventId, orderId: order.id, paymentStatus };
  }

  async reconcile(orderId) {
    const { data: order, error } = await supabase.from("orders").select("*").eq("id", orderId).single();
    if (error || !order) throw new AppError("Order not found.", 404);
    if (!order.payment_reference) throw new AppError("Order has no Maya payment reference.", 409);

    const payment = await this.retrievePayment(order.payment_reference);
    const status = payment.paymentStatus || payment.status;
    const amount = Number(payment.amount ?? payment.totalAmount?.value ?? payment.totalAmount?.amount);
    const currency = payment.currency || payment.totalAmount?.currency;
    await this.applyPaymentStatus(order, status, amount, currency);
    return { orderId, mayaStatus: status, amount, currency };
  }
}
