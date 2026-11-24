import "dotenv/config";

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "JWT_SECRET"];
for (const key of required) {
  if (!process.env[key]) console.warn(`[env] Missing ${key}. Configure it before using the backend.`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "2h",
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",

  mayaBaseUrl: process.env.MAYA_BASE_URL || "https://pg-sandbox.paymaya.com",
  mayaPublicKey: process.env.MAYA_PUBLIC_KEY || "",
  mayaSecretKey: process.env.MAYA_SECRET_KEY || "",
  mayaSuccessUrl: process.env.MAYA_SUCCESS_URL || "",
  mayaFailureUrl: process.env.MAYA_FAILURE_URL || "",
  mayaCancelUrl: process.env.MAYA_CANCEL_URL || "",
  mayaWebhookIps: (process.env.MAYA_WEBHOOK_IPS || "13.229.160.234,3.1.199.75").split(",").map(v => v.trim()).filter(Boolean),
  mayaAllowAnyWebhookIp: process.env.MAYA_ALLOW_ANY_WEBHOOK_IP === "true",

  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 8000),
  aiMaxInput: Number(process.env.AI_MAX_INPUT || 1000),

  studentDiscountPercent: Number(process.env.STUDENT_DISCOUNT_PERCENT || 10),
  currency: process.env.CURRENCY || "PHP"
};
