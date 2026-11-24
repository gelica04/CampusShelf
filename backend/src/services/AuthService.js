import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";
import { UserRepository } from "../repositories/UserRepository.js";
import { AppError } from "../utils/AppError.js";

const users = new UserRepository();

export class AuthService {
  async register(input) {
    if (await users.findByEmail(input.email)) throw new AppError("Email already registered.", 409, null, "EMAIL_EXISTS");
    const passwordHash = await bcrypt.hash(input.password, 12);
    const { data, error } = await supabase.from("users").insert({
      email: input.email.toLowerCase(),
      password_hash: passwordHash,
      full_name: input.fullName,
      student_id: input.studentId || null,
      role: "customer",
      student_verified: false
    }).select("id,email,full_name,student_id,role,student_verified").single();
    if (error) throw new AppError(error.message, 400);
    return data;
  }

  async login(input) {
    const user = await users.findByEmail(input.email);
    if (!user || !await bcrypt.compare(input.password, user.password_hash)) {
      throw new AppError("Invalid email or password.", 401, null, "LOGIN_FAILED");
    }
    if (!user.is_active) throw new AppError("Account is inactive.", 403);
    const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    return {
      token,
      user: {
        id: user.id, email: user.email, full_name: user.full_name,
        student_id: user.student_id, role: user.role, student_verified: user.student_verified
      }
    };
  }
}
