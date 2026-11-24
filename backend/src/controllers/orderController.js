import { OrderService } from "../services/OrderService.js";
import { success } from "../utils/apiResponse.js";
const service = new OrderService();
export const checkout = async(req,res,next)=>{try{success(res,await service.checkout(req.user,req.body),"Order created.",201);}catch(e){next(e)}};
export const mine = async(req,res,next)=>{try{success(res,await service.mine(req.user.id));}catch(e){next(e)}};
export const get = async(req,res,next)=>{try{success(res,await service.get(req.user.id,req.params.id));}catch(e){next(e)}};
export const all = async(req,res,next)=>{try{success(res,await service.all());}catch(e){next(e)}};
export const status = async(req,res,next)=>{try{success(res,await service.status(req.params.id,req.body.status,req.user.id),"Order status updated.");}catch(e){next(e)}};
