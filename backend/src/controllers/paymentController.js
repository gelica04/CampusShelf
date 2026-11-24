import { supabase } from "../config/supabase.js";
import { MayaPaymentService } from "../services/MayaPaymentService.js";
import { success } from "../utils/apiResponse.js";
import { AppError } from "../utils/AppError.js";

const service = new MayaPaymentService();

// CREATE MAYA CHECKOUT
export const createCheckout = async (req, res, next) => {
  try {
    const { data: order, error } = await supabase
      .from("orders")
      .select("*, order_items(*, products(name,sku))")
      .eq("id", req.params.orderId)
      .eq("user_id", req.user.id)
      .single();

    if (error || !order) {
      throw new AppError("Order not found.", 404);
    }

    if (order.payment_status === "paid") {
      throw new AppError("Order is already paid.", 409);
    }

if (order.payment_reference) {
  throw new AppError(
    "A Maya checkout already exists. Verify payment status before retrying.",
    409,
    null,
    "PAYMENT_ALREADY_INITIATED"
  );
}

    const result = await service.createCheckout(order);

    success(res, result, "Maya checkout created.");
  
} catch (error) {
  console.error("MAYA CHECKOUT FAILED:", {
    name: error?.name,
    message: error?.message,
    code: error?.code,
    status: error?.statusCode,
    stack: error?.stack
  });

  next(error);
}

};

// MAYA WEBHOOK
export const webhook = async (req, res, next) => {
  try {
    const result = await service.processWebhook(req.body);

    success(res, result, "Webhook received.");
  } catch (error) {
    next(error);
  }
};

// CUSTOMER PAYMENT VERIFICATION
export const verifyPayment = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    // Customer can only verify their own order.
    const { data: order, error } = await supabase
      .from("orders")
      .select("id, user_id, payment_status, payment_provider")
      .eq("id", orderId)
      .eq("user_id", req.user.id)
      .single();

    if (error || !order) {
      throw new AppError("Order not found.", 404);
    }

    if (order.payment_provider !== "maya") {
      throw new AppError(
        "This order does not use Maya.",
        409
      );
    }

    // Verify the transaction directly with Maya.
    const result = await service.reconcile(orderId);

    // Read the updated order status.
    const { data: updatedOrder, error: readError } =
      await supabase
        .from("orders")
        .select("id, payment_status, status, paid_at")
        .eq("id", orderId)
        .eq("user_id", req.user.id)
        .single();

    if (readError || !updatedOrder) {
      throw new AppError(
        "Unable to retrieve updated payment status.",
        500
      );
    }

    success(
      res,
      {
        ...updatedOrder,
        mayaStatus: result.mayaStatus ?? null
      },
      "Payment verification completed."
    );
  } catch (error) {
    next(error);
  }
};

// ADMIN PAYMENT RECONCILIATION
export const reconcile = async (req, res, next) => {
  try {
    const result = await service.reconcile(
      req.params.orderId
    );

    success(
      res,
      result,
      "Payment reconciled."
    );
  } catch (error) {
    next(error);
  }
};