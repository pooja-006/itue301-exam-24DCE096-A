import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNumber: {
      type: String,
      required: true,
      unique: true,
      default: () => `MS-${randomUUID().replaceAll("-", "").toUpperCase()}`,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    appointmentDate: {
      type: Date,
      required: [true, "Appointment date is required."],
    },
    consultationType: {
      type: String,
      enum: ["in-person", "video"],
      required: true,
    },
    fee: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
      required: true,
    },
    activeSlotKey: { type: String, select: false },
  },
  { timestamps: true },
);

appointmentSchema.index({ activeSlotKey: 1 }, { unique: true, sparse: true });
appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ doctor: 1, appointmentDate: 1 });

appointmentSchema.pre("save", function setActiveSlotKey() {
  if (["pending", "confirmed"].includes(this.status)) {
    this.activeSlotKey = `${this.doctor.toString()}_${this.appointmentDate.getTime()}`;
  } else {
    this.activeSlotKey = undefined;
  }
});

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
