import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import asyncHandler from "../middleware/asyncHandler.js";

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function validateAvailability(availability) {
  if (!Array.isArray(availability)) {
    return "availability must be an array.";
  }

  const entries = [];
  for (const slot of availability) {
    if (
      !Number.isInteger(slot.dayOfWeek) ||
      slot.dayOfWeek < 0 ||
      slot.dayOfWeek > 6 ||
      !timePattern.test(slot.startTime) ||
      !timePattern.test(slot.endTime) ||
      slot.startTime >= slot.endTime
    ) {
      return "Each availability entry needs a dayOfWeek (0-6) and valid startTime/endTime in HH:mm format.";
    }

    entries.push(slot);
  }

  for (let first = 0; first < entries.length; first += 1) {
    for (let second = first + 1; second < entries.length; second += 1) {
      const one = entries[first];
      const two = entries[second];
      if (
        one.dayOfWeek === two.dayOfWeek &&
        one.startTime < two.endTime &&
        two.startTime < one.endTime
      ) {
        return "Availability entries for the same day cannot overlap.";
      }
    }
  }

  return null;
}

export const getMyDoctor = asyncHandler(async (request, response) => {
  const doctor = await Doctor.findOne({ user: request.user._id })
    .select("-user -email -__v");

  if (!doctor) {
    const error = new Error("Doctor profile not found.");
    error.statusCode = 404;
    throw error;
  }

  response.json({ success: true, data: { doctor } });
});

export const listDoctors = asyncHandler(async (request, response) => {
  const filter = {};
  const { specialization, consultationType, isAvailable } = request.query;

  if (specialization) {
    filter.specialization = new RegExp(
      specialization.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
  }
  if (consultationType) {
    if (!["in-person", "video"].includes(consultationType)) {
      const error = new Error("consultationType must be in-person or video.");
      error.statusCode = 400;
      throw error;
    }
    filter.consultationTypes = consultationType;
  }
  if (isAvailable !== undefined) {
    if (!["true", "false"].includes(isAvailable)) {
      const error = new Error("isAvailable must be true or false.");
      error.statusCode = 400;
      throw error;
    }
    filter.isAvailable = isAvailable === "true";
  }

  const doctors = await Doctor.find(filter)
    .select("name specialization consultationTypes consultationFees isAvailable availability")
    .sort({ name: 1 });
  response.json({ success: true, data: { doctors } });
});

export const updateDoctor = asyncHandler(async (request, response) => {
  const { id } = request.params;
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("Doctor ID is invalid.");
    error.statusCode = 400;
    throw error;
  }

  const updates = {};
  const { isAvailable, availability } = request.body;

  if (isAvailable !== undefined) {
    if (typeof isAvailable !== "boolean") {
      const error = new Error("isAvailable must be a boolean.");
      error.statusCode = 400;
      throw error;
    }
    updates.isAvailable = isAvailable;
  }
  if (availability !== undefined) {
    const validationMessage = validateAvailability(availability);
    if (validationMessage) {
      const error = new Error(validationMessage);
      error.statusCode = 400;
      throw error;
    }
    updates.availability = availability;
  }
  if (Object.keys(updates).length === 0) {
    const error = new Error("Provide isAvailable and/or availability to update.");
    error.statusCode = 400;
    throw error;
  }

  const doctor = await Doctor.findOneAndUpdate(
    { _id: id, user: request.user._id },
    { $set: updates },
    { new: true, runValidators: true },
  ).select("-user -email -__v");

  if (!doctor) {
    const error = new Error("Doctor profile not found.");
    error.statusCode = 404;
    throw error;
  }

  response.json({ success: true, data: { doctor } });
});
