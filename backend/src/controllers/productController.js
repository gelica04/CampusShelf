import { ProductService } from "../services/ProductService.js";
import { success } from "../utils/apiResponse.js";
const service = new ProductService();

export const list = async (req,res,next) => {
  try {
    const data = await service.list({
      q: req.query.q,
      categoryId: req.query.categoryId,
      courseCode: req.query.courseCode,
      limit: Number(req.query.limit || 50),
      offset: Number(req.query.offset || 0)
    }, req.user?.role === "admin");
    success(res, data);
  } catch(e){ next(e); }
};

export const get = async (req,res,next) => { try { success(res, await service.get(req.params.id)); } catch(e){ next(e); } };
export const create = async (req,res,next) => { try { success(res, await service.create(req.body), "Product created.", 201); } catch(e){ next(e); } };
export const update = async (req,res,next) => { try { success(res, await service.update(req.params.id, req.body), "Product updated."); } catch(e){ next(e); } };
export const remove = async (req,res,next) => { try { success(res, await service.remove(req.params.id), "Product archived."); } catch(e){ next(e); } };
