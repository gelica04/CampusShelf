import { AppError } from "../utils/AppError.js";

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(
        "Validation failed.",
        422,
        result.error.issues.map(i => ({ field: i.path.join("."), message: i.message })),
        "VALIDATION_ERROR"
      ));
    }
    req.body = result.data;
    next();
  };
}
