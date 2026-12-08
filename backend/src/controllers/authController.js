import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../middleware/asyncHandler.js";

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

export const register = asyncHandler(async (request, response) => {
  const { name, email, password } = request.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!name || !normalizedEmail || !password) {
    const error = new Error("Name, email, and password are required.");
    error.statusCode = 400;
    throw error;
  }
  const user = new User({
    name,
    email: normalizedEmail,
    password,
    role: "patient",
  });
  await user.save();

  response.status(201).json({
    success: true,
    data: {
      token: createToken(user),
      user: user.toJSON(),
    },
  });
});

export const login = asyncHandler(async (request, response) => {
  const { email, password } = request.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    const error = new Error("Email and password are required.");
    error.statusCode = 400;
    throw error;
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  response.json({
    success: true,
    data: {
      token: createToken(user),
      user: user.toJSON(),
    },
  });
});
