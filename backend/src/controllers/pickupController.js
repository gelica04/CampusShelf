import { PickupService } from "../services/PickupService.js";
import { success } from "../utils/apiResponse.js";
const service = new PickupService();
export const slots = async(req,res,next)=>{try{success(res,await service.slots());}catch(e){next(e)}};
export const reserve = async(req,res,next)=>{try{success(res,await service.reserve(req.user.id,req.body.slotId),"Pickup slot reserved.",201);}catch(e){next(e)}};
