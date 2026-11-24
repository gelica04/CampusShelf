
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  AlertCircle,
  RefreshCw,
  BookOpen
} from "lucide-react";

import { api, peso } from "./api";

export default function PaymentResult({
  token,
  onViewOrders,
  onGoHome
}) {
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId");
  const isSuccessRedirect =
    window.location.pathname === "/payment/success";

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const checkOrder = useCallback(async () => {
    if (!orderId) {
      setError("Order ID is missing.");
      setLoading(false);
      return;
    }

    if (!token) {
      setError("Please sign in to view your order status.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await api(`/orders/${orderId}`, {
        token
      });

      setOrder(data);
    } catch (err) {
      setError(
        err.message || "Unable to check payment status."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, token]);

  useEffect(() => {
    checkOrder();
  }, [checkOrder]);

  const paymentStatus =
    order?.payment_status?.toLowerCase() || "pending";

  const isPaid = paymentStatus === "paid";

  const isFailed = [
    "failed",
    "expired",
    "cancelled"
  ].includes(paymentStatus);

  let title = "Verifying your payment";
  let description =
    "Your payment was submitted. We're checking its status with CampusShelf.";

  if (isPaid) {
    title = "Payment Confirmed!";
    description =
      "Your payment has been verified. Thank you for shopping with CampusShelf!";
  } else if (isFailed) {
    title = "Payment Not Completed";
    description =
      "This order is not marked as paid. Please review its status before trying again.";
  } else if (order) {
    title = "Payment Verification Pending";
    description =
      "Maya may have completed your payment, but CampusShelf has not confirmed it yet.";
  }

  if (!isSuccessRedirect) {
    title = "Payment Result";
    description =
      "Check your order's current payment status below.";
  }

  return (
    <main style={styles.page}>
      <section style={styles.card}>
        <div style={styles.iconWrap}>
          {isPaid ? (
            <CheckCircle2 size={43} color="#27834f" />
          ) : isFailed ? (
            <AlertCircle size={43} color="#b44e48" />
          ) : (
            <Clock3 size={43} color="#a56b43" />
          )}
        </div>

        <p style={styles.eyebrow}>
          CAMPUSSHELF · PAYMENT STATUS
        </p>

        <h1 style={styles.title}>{title}</h1>

        <p style={styles.description}>
          {description}
        </p>

        {loading ? (
          <p style={styles.notice}>
            Checking your order...
          </p>
        ) : (
          <>
            {order && (
              <div style={styles.details}>
                <div style={styles.detailRow}>
                  <span>Order ID</span>
                  <strong>
                    {order.id?.slice(0, 8)}
                  </strong>
                </div>

                <div style={styles.detailRow}>
                  <span>Total</span>
                  <strong>
                    {peso(order.total)}
                  </strong>
                </div>

                <div style={styles.detailRow}>
                  <span>Payment status</span>
                  <strong style={{
                    color: isPaid
                      ? "#27834f"
                      : isFailed
                        ? "#b44e48"
                        : "#a56b43"
                  }}>
                    {paymentStatus.toUpperCase()}
                  </strong>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" style={styles.error}>
                {error}
              </p>
            )}
          </>
        )}

        <div style={styles.buttons}>
          <button
            type="button"
            onClick={checkOrder}
            disabled={loading}
            style={styles.secondaryButton}
          >
            <RefreshCw size={17} />
            Check Again
          </button>

          <button
            type="button"
            onClick={onViewOrders}
            style={styles.primaryButton}
          >
            <BookOpen size={17} />
            View My Orders
          </button>
        </div>

        <button
          type="button"
          onClick={onGoHome}
          style={styles.homeButton}
        >
          Back to CampusShelf
        </button>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: "24px 12px",
    background:
      "linear-gradient(135deg, #3d233d, #6d5364)"
  },

  card: {
    width: "100%",
    maxWidth: "560px",
    padding: "clamp(22px, 5vw, 48px)",
    borderRadius: "28px",
    background: "#fffaf6",
    textAlign: "center",
    boxShadow: "0 25px 70px rgba(20, 8, 20, 0.25)"
  },

  iconWrap: {
    width: "80px",
    height: "80px",
    borderRadius: "25px",
    background: "#f8e7df",
    display: "grid",
    placeItems: "center",
    margin: "0 auto 24px"
  },

  eyebrow: {
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "2px",
    color: "#c67a64",
    marginBottom: "14px"
  },

  title: {
    fontFamily: "'DM Serif Display', Georgia, serif",
    color: "#3b243a",
    fontSize: "clamp(30px, 6vw, 46px)",
    lineHeight: 1.1,
    marginBottom: "16px"
  },

  description: {
    color: "#836f7d",
    fontSize: "15px",
    lineHeight: 1.7,
    marginBottom: "24px"
  },

  notice: {
    color: "#805d70",
    padding: "16px"
  },

  details: {
    background: "#f8f0eb",
    borderRadius: "16px",
    padding: "20px",
    textAlign: "left",
    marginBottom: "20px"
  },

  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "10px",
    padding: "10px 0",
    fontSize: "14px",
    color: "#6b5366"
  },

  error: {
    color: "#b44e48",
    padding: "14px",
    background: "#ffe8e3",
    borderRadius: "12px"
  },

  buttons: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    justifyContent: "center"
  },

  primaryButton: {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "8px",
    border: "none",
    padding: "14px 20px",
    borderRadius: "12px",
    color: "#fff",
    background: "#422543",
    fontWeight: "700",
    cursor: "pointer"
  },

  secondaryButton: {
    display: "inline-flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "8px",
    border: "1px solid #e8cfc4",
    padding: "14px 20px",
    borderRadius: "12px",
    color: "#422543",
    background: "#f8e7df",
    fontWeight: "700",
    cursor: "pointer"
  },

  homeButton: {
    marginTop: "22px",
    background: "transparent",
    border: "none",
    color: "#9c675b",
    fontWeight: "700",
    cursor: "pointer",
    textDecoration: "underline"
  }
};
