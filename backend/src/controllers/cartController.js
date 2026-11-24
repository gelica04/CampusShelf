import { CartService } from "../services/CartService.js";
import { success } from "../utils/apiResponse.js";
const service = new CartService();
export const get = async(req,res,next)=>{try{success(res,await service.get(req.user.id));}catch(e){next(e)}};
export const setItem = async(req,res,next)=>{try{success(res,await service.setItem(req.user.id,req.params.productId,req.body.quantity),"Cart updated.");}catch(e){next(e)}};
export const clear = async(req,res,next)=>{try{success(res,await service.clear(req.user.id),"Cart cleared.");}catch(e){next(e)}};
