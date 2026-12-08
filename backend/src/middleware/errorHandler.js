function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || "Internal server error.";

  if (error.name === "ValidationError" || error.name === "CastError") {
    statusCode = 400;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = error.keyPattern?.activeSlotKey
      ? "That doctor already has an appointment at this time."
      : "A record with the provided unique value already exists.";
  } else if (error.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Request body contains invalid JSON.";
  }

  if (statusCode >= 500) {
    console.error(error);
    message = "Internal server error.";
  }

  response.status(statusCode).json({
    success: false,
    message,
    ...(error.details ? { errors: error.details } : {}),
  });
}

export default errorHandler;
