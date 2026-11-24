import express from "express";
import swaggerUi from "swagger-ui-express";
import fs from "node:fs";
import { env } from "./config/env.js";
import { securityMiddleware } from "./middleware/security.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { success } from "./utils/apiResponse.js";

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import cartRoutes from "./routes/cart.js";
import orderRoutes from "./routes/orders.js";
import pickupRoutes from "./routes/pickup.js";
import adminRoutes from "./routes/admin.js";
import aiRoutes from "./routes/ai.js";
import paymentRoutes from "./routes/payments.js";

const app = express();
app.set("trust proxy", 1);
app.use(...securityMiddleware);
app.use(express.json({ limit: "1mb" }));

app.get("/api/v1/health", (req,res) =>
  success(res, { status:"healthy", service:"campus-bookstore-backend", paymentProvider:"maya" })
);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/pickup", pickupRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/payments", paymentRoutes);

const openapi = JSON.parse(fs.readFileSync(new URL("../openapi.json", import.meta.url), "utf8"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(errorHandler);

if (env.nodeEnv !== "test") {
  const server = app.listen(env.port, () => {
    console.log("==================================");
    console.log("CampusShelf Backend is running!");
    console.log(`API: http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv}`);
    console.log("==================================");
  });

  server.on("error", (error) => {
    console.error("SERVER ERROR:", error);
  });

  server.on("close", () => {
    console.log("WARNING: Backend server has closed!");
  });

  // Keep the server referenced by the Node.js event loop.
  server.ref();
}

export default app;
