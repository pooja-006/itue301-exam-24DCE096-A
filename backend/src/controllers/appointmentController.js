import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import asyncHandler from "../middleware/asyncHandler.js";
import eventEmitter from "../events/eventEmitter.js";

function isWithinAvailability(doctor, date) {
  const dayOfWeek = date.getUTCDay();
  const time = `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes(),
  ).padStart(2, "0")}`;

  return doctor.availability.some(
    (slot) =>
      slot.dayOfWeek === dayOfWeek &&
      slot.startTime <= time &&
      time < slot.endTime,
  );
}

function appointmentQuery(request) {
  const filter = {};
  const { status, consultationType, from, to } = request.query;

  if (status) {
    if (!["pending", "confirmed", "completed", "cancelled"].includes(status)) {
      const error = new Error("status is not a valid appointment status.");
      error.statusCode = 400;
      throw error;
    }
    filter.status = status;
  }
  if (consultationType) {
    if (!["in-person", "video"].includes(consultationType)) {
      const error = new Error("consultationType must be in-person or video.");
      error.statusCode = 400;
      throw error;
    }
    filter.consultationType = consultationType;
  }

  if (from || to) {
    filter.appointmentDate = {};
    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) {
        const error = new Error("from must be a valid date.");
        error.statusCode = 400;
        throw error;
      }
      filter.appointmentDate.$gte = fromDate;
    }
    if (to) {
      const toDate = new Date(to);
      if (Number.isNaN(toDate.getTime())) {
        const error = new Error("to must be a valid date.");
        error.statusCode = 400;
        throw error;
      }
      filter.appointmentDate.$lte = toDate;
    }
  }

  return filter;
}

function findAppointments(filter) {
  return Appointment.find(filter)
    .populate("doctor", "name specialization")
    .populate("patient", "name email")
    .sort({ appointmentDate: 1 });
}

export const createAppointment = asyncHandler(async (request, response) => {
  const { doctorId } = request.body;
  const consultationType = request.consultationType;
  const doctor = await Doctor.findById(doctorId);

  if (!doctor || !doctor.isAvailable) {
    const error = new Error("Doctor not found or currently unavailable.");
    error.statusCode = 404;
    throw error;
  }
  if (!doctor.consultationTypes.includes(consultationType)) {
    const error = new Error("Doctor does not offer this consultation type.");
    error.statusCode = 400;
    throw error;
  }
  if (!isWithinAvailability(doctor, request.appointmentDate)) {
    const error = new Error("Appointment time is outside the doctor's UTC availability.");
    error.statusCode = 400;
    throw error;
  }

  const consultationFee = doctor.consultationFees["in-person"];
  if (typeof consultationFee !== "number" || !Number.isFinite(consultationFee)) {
    const error = new Error("The doctor does not have a valid base consultation fee.");
    error.statusCode = 400;
    throw error;
  }

  const appointment = await Appointment.create({
    patient: request.user.id,
    doctor: doctor._id,
    appointmentDate: request.appointmentDate,
    consultationType,
    fee: consultationType === "video"
      ? Math.round(consultationFee * 0.8)
      : consultationFee,
  });

  eventEmitter.emit("appointment-booked", {
    appointmentId: appointment._id,
    appointmentNumber: appointment.appointmentNumber,
    patientId: appointment.patient,
    doctorId: appointment.doctor.toString(),
    appointmentDate: appointment.appointmentDate,
  });

  await appointment.populate("doctor", "name specialization");
  response.status(201).json({ success: true, data: { appointment } });
});

export const listMyAppointments = asyncHandler(async (request, response) => {
  const filter = appointmentQuery(request);
  filter.patient = request.user.id;
  const appointments = await findAppointments(filter);
  response.json({ success: true, data: { appointments } });
});

export const listDoctorAppointments = asyncHandler(async (request, response) => {
  const filter = appointmentQuery(request);
  const doctor = await Doctor.findOne({ user: request.user.id }).select("_id");
  if (!doctor) {
    const error = new Error("Doctor profile not found.");
    error.statusCode = 404;
    throw error;
  }

  filter.doctor = doctor._id;
  const appointments = await findAppointments(filter);
  response.json({ success: true, data: { appointments } });
});

export const cancelAppointment = asyncHandler(async (request, response) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Appointment ID is invalid.");
    error.statusCode = 400;
    throw error;
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    const error = new Error("Appointment not found.");
    error.statusCode = 404;
    throw error;
  }
  if (appointment.patient.toString() !== request.user.id) {
    const error = new Error("You can only cancel your own appointments.");
    error.statusCode = 403;
    throw error;
  }
  if (
    !["pending", "confirmed"].includes(appointment.status) ||
    appointment.appointmentDate <= new Date()
  ) {
    const error = new Error("Only upcoming pending or confirmed appointments can be cancelled.");
    error.statusCode = 409;
    throw error;
  }

  appointment.status = "cancelled";
  await appointment.save();
  response.json({ success: true, data: { appointment } });
});

export const updateAppointmentStatus = asyncHandler(async (request, response) => {
  const { id } = request.params;
  const { status } = request.body;
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Appointment ID is invalid.");
    error.statusCode = 400;
    throw error;
  }
  if (!["confirmed", "completed"].includes(status)) {
    const error = new Error("Doctors may set status to confirmed or completed.");
    error.statusCode = 400;
    throw error;
  }

  const doctor = await Doctor.findOne({ user: request.user.id }).select("_id");
  if (!doctor) {
    const error = new Error("Doctor profile not found.");
    error.statusCode = 404;
    throw error;
  }

  const appointment = await Appointment.findOne({
    _id: id,
    doctor: doctor._id,
  });
  if (!appointment) {
    const error = new Error("Appointment not found.");
    error.statusCode = 404;
    throw error;
  }
  if (
    (status === "confirmed" && appointment.status !== "pending") ||
    (status === "completed" &&
      (appointment.status !== "confirmed" || appointment.appointmentDate > new Date()))
  ) {
    const error = new Error("Appointment cannot transition to the requested status.");
    error.statusCode = 409;
    throw error;
  }

  appointment.status = status;
  await appointment.save();
  response.json({ success: true, data: { appointment } });
});
