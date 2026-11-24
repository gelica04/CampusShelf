export function success(res, data = null, message = "Success", status = 200, meta = null) {
  return res.status(status).json({
    success: true,
    message,
    data,
    error: null,
    meta
  });
}

export function failure(res, message = "Request failed", status = 400, details = null, code = null) {
  return res.status(status).json({
    success: false,
    message,
    data: null,
    error: { code, details }
  });
}
