import jwt from "jsonwebtoken";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import asyncHandler from "../middleware/asyncHandler.js";

function createToken(user) {
  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    { subject: user._id.toString(), expiresIn: "1h" },
  );
}

export const register = asyncHandler(async (request, response) => {
  const { name, email, password, role = "patient" } = request.body;
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!name || !normalizedEmail || !password) {
    const error = new Error("Name, email, and password are required.");
    error.statusCode = 400;
    throw error;
  }
  if (!["patient", "doctor"].includes(role)) {
    const error = new Error("Role must be patient or doctor.");
    error.statusCode = 400;
    throw error;
  }

  let doctorProfile;
  if (role === "doctor") {
    doctorProfile = await Doctor.findOne({ email: normalizedEmail });
    if (!doctorProfile) {
      const error = new Error("Doctor registration requires a seeded doctor email.");
      error.statusCode = 403;
      throw error;
    }
    if (doctorProfile.user) {
      const error = new Error("This doctor profile already has an account.");
      error.statusCode = 409;
      throw error;
    }
  }

  const user = new User({ name, email: normalizedEmail, password, role });
  await user.validate();

  if (doctorProfile) {
    const linkedProfile = await Doctor.findOneAndUpdate(
      {
        _id: doctorProfile._id,
        $or: [{ user: { $exists: false } }, { user: null }],
      },
      { $set: { user: user._id } },
      { new: true },
    );
    if (!linkedProfile) {
      const error = new Error("This doctor profile already has an account.");
      error.statusCode = 409;
      throw error;
    }
  }

  try {
    await user.save();
  } catch (error) {
    if (doctorProfile) {
      await Doctor.updateOne(
        { _id: doctorProfile._id, user: user._id },
        { $unset: { user: 1 } },
      );
    }
    throw error;
  }

  response.status(201).json({
    success: true,
    data: {
      token: createToken(user),
      user: user.toJSON(),
    },
  });
});

export const login = asyncHandler(async (request, response) => {
  const { email, password } = request.body;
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
