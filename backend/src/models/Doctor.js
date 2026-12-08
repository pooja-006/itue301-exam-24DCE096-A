import mongoose from "mongoose";

const availabilitySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
      validate: {
        validator: Number.isInteger,
        message: "dayOfWeek must be an integer from 0 to 6.",
      },
    },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false },
);

const doctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, "Doctor name is required."],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, "Doctor email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."],
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required."],
      trim: true,
      maxlength: 100,
    },
    consultationTypes: {
      type: [{ type: String, enum: ["in-person", "video"] }],
      required: true,
      validate: {
        validator: (types) => types.length > 0,
        message: "At least one consultation type is required.",
      },
    },
    consultationFees: {
      "in-person": { type: Number, min: 0 },
      video: { type: Number, min: 0 },
    },
    isAvailable: { type: Boolean, default: true },
    availability: {
      type: [availabilitySchema],
      default: [],
    },
  },
  { timestamps: true },
);

doctorSchema.index({ specialization: 1, isAvailable: 1 });

const Doctor = mongoose.model("Doctor", doctorSchema);

export default Doctor;
