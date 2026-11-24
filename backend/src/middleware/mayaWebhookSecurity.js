
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

function normalizeIp(ip = "") {
  return ip.replace(/^::ffff:/, "");
}

export function mayaWebhookSecurity(req, res, next) {
  // Use the IP resolved by Express.
  // The trusted proxy must be configured correctly.
  const ip = normalizeIp(
    req.ip ||
    req.socket.remoteAddress ||
    ""
  );

  if (env.mayaAllowAnyWebhookIp) {
    return next();
  }

  if (!env.mayaWebhookIps.includes(ip)) {
    return next(
      new AppError(
        "Webhook source IP is not allowed.",
        403,
        { ip },
        "MAYA_WEBHOOK_IP_REJECTED"
      )
    );
  }

  next();
}
