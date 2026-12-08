import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name cannot exceed 80 characters."],
    },
    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."],
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      select: false,
      minlength: [8, "Password must be at least 8 characters."],
      validate: {
        validator: (password) => Buffer.byteLength(password, "utf8") <= 72,
        message: "Password cannot exceed 72 UTF-8 bytes.",
      },
    },
    role: {
      type: String,
      enum: ["patient", "doctor"],
      default: "patient",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(document, result) {
        delete result.password;
        delete result.__v;
        return result;
      },
    },
  },
);

userSchema.pre("save", async function hashPassword() {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
