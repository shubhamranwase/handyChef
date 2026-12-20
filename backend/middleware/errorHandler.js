export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const message =
    err.publicMessage ||
    (statusCode >= 500
      ? "Something went wrong while talking to handyChef AI. Please try again."
      : err.message);

  if (statusCode >= 500) {
    console.error("[handyChef API Error]", err);
  }

  return res.status(statusCode).json({ error: message });
}
