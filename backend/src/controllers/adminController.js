import { AdminService } from "../services/AdminService.js";
import { ProductService } from "../services/ProductService.js";
import { OrderService } from "../services/OrderService.js";
import { success } from "../utils/apiResponse.js";

const admin = new AdminService();
const products = new ProductService();
const orders = new OrderService();

export const dashboard = async(req,res,next)=>{try{success(res,await admin.dashboard());}catch(e){next(e)}};
export const categories = async(req,res,next)=>{try{success(res,await admin.categories());}catch(e){next(e)}};
export const createCategory = async(req,res,next)=>{try{success(res,await admin.createCategory(req.body),"Category created.",201);}catch(e){next(e)}};
export const coupons = async(req,res,next)=>{try{success(res,await admin.coupons());}catch(e){next(e)}};
export const createCoupon = async(req,res,next)=>{try{success(res,await admin.createCoupon(req.body),"Coupon created.",201);}catch(e){next(e)}};
export const updateCoupon = async(req,res,next)=>{try{success(res,await admin.updateCoupon(req.params.id,req.body),"Coupon updated.");}catch(e){next(e)}};
export const stock = async(req,res,next)=>{try{success(res,await admin.stock(req.params.id,req.body.stock,req.body.expectedStock),"Stock updated.");}catch(e){next(e)}};
export const ordersAll = async(req,res,next)=>{try{success(res,await orders.all());}catch(e){next(e)}};
export const orderStatus = async(req,res,next)=>{try{success(res,await orders.status(req.params.id,req.body.status,req.user.id),"Order status updated.");}catch(e){next(e)}};
export const productCreate = async(req,res,next)=>{try{success(res,await products.create(req.body),"Product created.",201);}catch(e){next(e)}};
export const productUpdate = async(req,res,next)=>{try{success(res,await products.update(req.params.id,req.body),"Product updated.");}catch(e){next(e)}};
export const productDelete = async(req,res,next)=>{try{success(res,await products.remove(req.params.id),"Product archived.");}catch(e){next(e)}};
