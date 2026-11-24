import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";
import { AppError } from "../utils/AppError.js";

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) throw new AppError("Authentication required.", 401, null, "AUTH_REQUIRED");
    const token = header.slice(7);
    const payload = jwt.verify(token, env.jwtSecret);
    if (!supabase) throw new AppError("Database is not configured.", 500);
    const { data, error } = await supabase
      .from("users")
      .select("id,email,full_name,student_id,role,student_verified,is_active")
      .eq("id", payload.sub)
      .single();
    if (error || !data || !data.is_active) throw new AppError("Account is unavailable.", 401, null, "AUTH_INVALID");
    req.user = data;
    next();
  } catch (err) {
    next(err instanceof AppError ? err : new AppError("Invalid or expired token.", 401, null, "AUTH_INVALID"));
  }
}

export const requireRole = (...allowed) => (req, res, next) => {
  if (!req.user || !allowed.includes(req.user.role)) {
    return next(new AppError("Forbidden.", 403, null, "FORBIDDEN"));
  }
  next();
};
