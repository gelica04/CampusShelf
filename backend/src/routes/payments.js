import { Router } from "express";
import express from "express";

import * as c from "../controllers/paymentController.js";

import {
  authenticate,
  requireRole
} from "../middleware/auth.js";

import {
  mayaWebhookSecurity
} from "../middleware/mayaWebhookSecurity.js";

const r = Router();

// CUSTOMER: CREATE MAYA CHECKOUT
r.post(
  "/maya/checkout/:orderId",
  authenticate,
  requireRole("customer"),
  c.createCheckout
);

// CUSTOMER: VERIFY OWN PAYMENT
r.post(
  "/maya/verify/:orderId",
  authenticate,
  requireRole("customer"),
  c.verifyPayment
);

// MAYA WEBHOOK
r.post(
  "/maya/webhook",
  express.json({ limit: "1mb" }),
  mayaWebhookSecurity,
  c.webhook
);

// ADMIN: RECONCILE PAYMENTS
r.post(
  "/maya/reconcile/:orderId",
  authenticate,
  requireRole("admin"),
  c.reconcile
);

export default r;