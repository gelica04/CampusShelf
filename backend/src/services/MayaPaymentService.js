
  import { env } from "../config/env.js";
  import { supabase } from "../config/supabase.js";
  import { AppError } from "../utils/AppError.js";
  import { fetchJson } from "../utils/http.js";
  import { toCents } from "../utils/money.js";

  function basicAuth(key) {
    return `Basic ${Buffer.from(`${key}:`).toString("base64")}`;
  }

  function paymentAmount(payment) {
    return Number(
      payment?.amount ??
      payment?.totalAmount?.amount ??
      payment?.totalAmount?.value
    );
  }

  function paymentCurrency(payment) {
    return (
      payment?.currency ??
      payment?.totalAmount?.currency
    );
  }

  function checkPaymentAmount(payment, order) {
    const amount = paymentAmount(payment);
    const currency = paymentCurrency(payment);

    if (
      !Number.isFinite(amount) ||
      currency !== env.currency ||
      Math.round(amount * 100) !== toCents(order.total)
    ) {
      throw new AppError(
        "Payment amount or currency does not match the order.",
        409,
        {
          expected: {
            amount: Number(order.total),
            currency: env.currency
          },
          received: { amount, currency }
        },
        "PAYMENT_RECONCILIATION_FAILED"
      );
    }
  }

  export class MayaPaymentService {
    ensureConfigured() {
      if (!env.mayaPublicKey || !env.mayaSecretKey) {
        throw new AppError(
          "Maya Sandbox keys are not configured.",
          503,
          null,
          "MAYA_NOT_CONFIGURED"
        );
      }
    }

    async createCheckout(order) {
      this.ensureConfigured();

      if (order.payment_status === "paid") {
        throw new AppError(
          "Order is already paid.",
          409
        );
      }

      const reference =
        order.request_reference_number || order.id;

      const payload = {
        totalAmount: {
          value: Number(order.total).toFixed(2),
          currency: env.currency
        },

        items: (order.order_items || []).map((item) => ({
          name:
            item.products?.name ||
            "Campus Bookstore item",

          quantity: String(item.quantity),

          amount: {
            value: Number(item.unit_price).toFixed(2),
            currency: env.currency
          },

          totalAmount: {
            value: (
              Number(item.unit_price) *
              Number(item.quantity)
            ).toFixed(2),
            currency: env.currency
          },

          code:
            item.products?.sku ||
            item.product_id
        })),

        redirectUrl: {
          success:
            `${env.mayaSuccessUrl}?orderId=${encodeURIComponent(order.id)}`,

          failure:
            `${env.mayaFailureUrl}?orderId=${encodeURIComponent(order.id)}`,

          cancel:
            `${env.mayaCancelUrl}?orderId=${encodeURIComponent(order.id)}`
        },

        requestReferenceNumber: reference,

        metadata: {
          orderId: order.id,
          source: "campus-bookstore"
        }
      };

      
let response;
let body;

try {
  const result = await fetchJson(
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

  response = result.response;
  body = result.body;

  console.log("Maya Checkout HTTP status:", response.status);
} catch (error) {
  console.error("Maya Checkout connection failed:", {
    name: error.name,
    message: error.message,
    cause: error.cause?.message
  });

  throw new AppError(
    "Unable to connect to Maya Checkout.",
    502,
    null,
    "MAYA_CONNECTION_FAILED"
  );
}


      
if (!response.ok) {
  console.error("Maya Checkout Error:", {
    httpStatus: response.status,
    contentType: response.headers.get("content-type")
  });

  if (response.status === 503) {
    throw new AppError(
      "Maya Sandbox is temporarily unavailable. Please try again later.",
      503,
      null,
      "MAYA_TEMPORARILY_UNAVAILABLE"
    );
  }

  throw new AppError(
    "Maya checkout creation failed. Check backend logs.",
    502,
    null,
    "MAYA_CREATE_FAILED"
  );
}

      const checkoutId =
        body?.checkoutId || body?.id;

      const redirectUrl = body?.redirectUrl;

      if (!checkoutId || !redirectUrl) {
        throw new AppError(
          "Incomplete Maya checkout response.",
          502,
          body,
          "MAYA_INVALID_RESPONSE"
        );
      }

      const { error } = await supabase
        .from("orders")
        .update({
          payment_provider: "maya",
          payment_reference: checkoutId,
          payment_status: "pending"
        })
        .eq("id", order.id);

      if (error) {
        throw new AppError(error.message, 500);
      }

      return {
        checkoutId,
        redirectUrl,
        requestReferenceNumber: reference
      };
    }

    async retrievePayment(paymentId) {
      this.ensureConfigured();

      const { response, body } = await fetchJson(
        `${env.mayaBaseUrl}/payments/v1/payments/${encodeURIComponent(paymentId)}`,
        {
          headers: {
            accept: "application/json",
            authorization: basicAuth(env.mayaSecretKey)
          }
        },
        15000
      );

      if (!response.ok) {
        throw new AppError(
          body?.message || "Maya payment retrieval failed.",
          502,
          body,
          "MAYA_RETRIEVE_FAILED"
        );
      }

      return body;
    }

    async findOrder(reference) {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("request_reference_number", reference)
        .single();

      if (error || !data) {
        throw new AppError(
          "Order not found for Maya reference.",
          404,
          { reference }
        );
      }

      return data;
    }

    async markPaid(order, paymentId) {
      const { error } = await supabase
        .from("orders")
        .update({
          payment_status: "paid",

          status:
            order.status === "pending"
              ? "paid"
              : order.status,

          paid_at: new Date().toISOString(),

          payment_reference:
            paymentId || order.payment_reference
        })
        .eq("id", order.id)
        .neq("payment_status", "paid");

      if (error) {
        throw new AppError(error.message, 500);
      }
    }

    async processWebhook(payload) {
      const eventId = payload?.id;

      const reference =
        payload?.requestReferenceNumber;

      const paymentStatus =
        payload?.paymentStatus || payload?.status;

      if (!eventId || !reference) {
        throw new AppError(
          "Invalid Maya webhook.",
          422,
          null,
          "MAYA_WEBHOOK_INVALID"
        );
      }

      // Locate the original order.
      const order = await this.findOrder(reference);

      // Validate BEFORE storing a successful event.
      if (paymentStatus === "PAYMENT_SUCCESS") {
        checkPaymentAmount(payload, order);
      }

      // Record the event for replay detection.
      const { error: insertError } = await supabase
        .from("payment_events")
        .insert({
          provider: "maya",
          event_id: eventId,
          request_reference_number: reference,
          event_type: paymentStatus || "UNKNOWN",
          payload
        });

      if (insertError) {
        const duplicate =
          insertError.code === "23505" ||
          String(insertError.message)
            .toLowerCase()
            .includes("duplicate");

        if (duplicate) {
          return {
            duplicate: true,
            eventId
          };
        }

        throw new AppError(
          insertError.message,
          500
        );
      }

      if (paymentStatus === "PAYMENT_SUCCESS") {
        await this.markPaid(order, eventId);
      }

      if (paymentStatus === "PAYMENT_FAILED") {
        const { error } = await supabase
          .from("orders")
          .update({ payment_status: "failed" })
          .eq("id", order.id)
          .neq("payment_status", "paid");

        if (error) throw new AppError(error.message, 500);
      }

      if (
        paymentStatus === "PAYMENT_EXPIRED" ||
        paymentStatus === "CHECKOUT_DROPOUT"
      ) {
        const { error } = await supabase
          .from("orders")
          .update({ payment_status: "expired" })
          .eq("id", order.id)
          .neq("payment_status", "paid");

        if (error) throw new AppError(error.message, 500);
      }

      return {
        duplicate: false,
        eventId,
        orderId: order.id,
        paymentStatus
      };
    }

    async reconcile(orderId) {
      const { data: order, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (error || !order) {
        throw new AppError(
          "Order not found.",
          404
        );
      }

      if (order.payment_status === "paid") {
        return {
          orderId,
          paymentStatus: "paid",
          alreadyPaid: true
        };
      }

      if (!order.payment_reference) {
        throw new AppError(
          "Order has no Maya payment reference.",
          409
        );
      }

      // Confirm directly with Maya.
      const payment = await this.retrievePayment(
        order.payment_reference
      );

      const status =
        payment.paymentStatus || payment.status;

      if (status === "PAYMENT_SUCCESS") {
        checkPaymentAmount(payment, order);

        await this.markPaid(
          order,
          payment.id || order.payment_reference
        );
      }

      return {
        orderId,
        mayaStatus: status,
        amount: paymentAmount(payment),
        currency: paymentCurrency(payment)
      };
    }
  }
