function authorize(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      const error = new Error("You do not have permission to perform this action.");
      error.statusCode = 403;
      next(error);
      return;
    }

    next();
  };
}

export default authorize;
