import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "./asyncHandler.js";

const authenticate = asyncHandler(async (request, response, next) => {
  const authorization = request.get("authorization");
  const [scheme, token] = authorization?.split(" ") || [];

  if (scheme !== "Bearer" || !token) {
    const error = new Error("A Bearer token is required.");
    error.statusCode = 401;
    throw error;
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    const error = new Error("Token is invalid or has expired.");
    error.statusCode = 401;
    throw error;
  }

  if (typeof payload !== "object" || typeof payload.sub !== "string") {
    const error = new Error("Token is invalid or has expired.");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(payload.sub).select("_id role");
  if (!user) {
    const error = new Error("Token is invalid or has expired.");
    error.statusCode = 401;
    throw error;
  }

  request.user = user;
  next();
});

export default authenticate;
