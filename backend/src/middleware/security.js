import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

export const securityMiddleware = [
  helmet(),
  
cors({
  origin: [
    env.frontendOrigin,
    'http://localhost:4173'
  ],
  credentials: true
}),

];
