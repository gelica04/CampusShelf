import { Router } from "express";
import * as c from "../controllers/pickupController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { pickupReserveSchema } from "../validators/schemas.js";
const r = Router();
r.get("/slots", c.slots);
r.post("/reserve", authenticate, validate(pickupReserveSchema), c.reserve);
export default r;
