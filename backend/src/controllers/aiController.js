import { AIService } from "../services/AIService.js";
import { success } from "../utils/apiResponse.js";
const service = new AIService();
export const recommend = async(req,res,next)=>{try{success(res,await service.recommend(req.body));}catch(e){next(e)}};
