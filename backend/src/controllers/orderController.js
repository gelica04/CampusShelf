import { OrderService } from "../services/OrderService.js";
import { VoucherService } from "../services/VoucherService.js";
import { success } from "../utils/apiResponse.js";
const service = new OrderService();
const vouchers = new VoucherService();
export const checkout = async(req,res,next)=>{try{success(res,await service.checkout(req.user,req.body),"Order created.",201);}catch(e){next(e)}};
export async function buyNow(req, res, next) {
  try {
    success(res, await service.buyNow(req.user, req.body), "Order created.", 201);
  } catch (error) {
    next(error);
  }
}

export async function voucherOptions(req, res, next) {
  try {
    res.set("Cache-Control", "private, no-store");
    success(res, await vouchers.options(req.body.items, req.user.student_verified));
  } catch (error) {
    next(error);
  }
}

export const mine = async(req,res,next)=>{try{success(res,await service.mine(req.user.id));}catch(e){next(e)}};
export const get = async(req,res,next)=>{try{success(res,await service.get(req.user.id,req.params.id));}catch(e){next(e)}};
export const all = async(req,res,next)=>{try{success(res,await service.all());}catch(e){next(e)}};
export const status = async(req,res,next)=>{try{success(res,await service.status(req.params.id,req.body.status,req.user.id),"Order status updated.");}catch(e){next(e)}};
