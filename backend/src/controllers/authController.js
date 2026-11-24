import { AuthService } from "../services/AuthService.js";
import { success } from "../utils/apiResponse.js";
const service = new AuthService();
export const register = async (req,res,next) => { try { success(res, await service.register(req.body), "Registration successful.", 201); } catch(e){ next(e); } };
export const login = async (req,res,next) => { try { success(res, await service.login(req.body), "Login successful."); } catch(e){ next(e); } };
