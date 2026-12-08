import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "./asyncHandler.js";

const authGuard = asyncHandler(async (request, response, next) => {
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

  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.id !== "string" ||
    !["patient", "doctor"].includes(payload.role)
  ) {
    const error = new Error("Token is invalid or has expired.");
    error.statusCode = 401;
    throw error;
  }

  const user = await User.findById(payload.id).select("_id role");
  if (!user || user.role !== payload.role) {
    const error = new Error("Token is invalid or has expired.");
    error.statusCode = 401;
    throw error;
  }

  request.user = { id: user._id.toString(), role: user.role };
  next();
});

export default authGuard;
