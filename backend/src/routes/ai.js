import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { aiSchema } from "../validators/schemas.js";
import { recommend } from "../controllers/aiController.js";
const r = Router();
r.post("/assistant", authenticate, validate(aiSchema), recommend);
export default r;
