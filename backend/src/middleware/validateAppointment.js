import mongoose from "mongoose";

export const allowedTimeSlots = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(date) {
  if (typeof date !== "string" || !datePattern.test(date)) return false;
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}

function validateAppointment(request, response, next) {
  const body = request.body || {};
  const {
    doctorId,
    date,
    timeSlot,
    visitType,
    appointmentDate: legacyDate,
    consultationType: legacyVisitType,
  } = body;
  const errors = [];
  const usesCanonicalFields =
    Object.prototype.hasOwnProperty.call(body, "date") ||
    Object.prototype.hasOwnProperty.call(body, "timeSlot") ||
    Object.prototype.hasOwnProperty.call(body, "visitType");

  if (!mongoose.isValidObjectId(doctorId)) {
    errors.push("doctorId must be a valid doctor ID.");
  }

  let parsedDate;
  let parsedTimeSlot = timeSlot;
  const selectedVisitType = usesCanonicalFields ? visitType : legacyVisitType;

  if (usesCanonicalFields) {
    if (!isValidCalendarDate(date)) {
      errors.push("date must be a valid YYYY-MM-DD date.");
    }
    if (!allowedTimeSlots.includes(timeSlot)) {
      errors.push("timeSlot must be one of the allowed hourly slots.");
    }
    if (isValidCalendarDate(date) && allowedTimeSlots.includes(timeSlot)) {
      parsedDate = new Date(`${date}T${timeSlot}:00.000Z`);
    }
  } else {
    parsedDate = new Date(legacyDate);
    if (
      typeof legacyDate !== "string" ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.getUTCSeconds() !== 0 ||
      parsedDate.getUTCMilliseconds() !== 0
    ) {
      errors.push("appointmentDate must be a valid date and time.");
    } else {
      parsedTimeSlot = parsedDate.toISOString().slice(11, 16);
      if (!allowedTimeSlots.includes(parsedTimeSlot)) {
        errors.push("timeSlot must be one of the allowed hourly slots.");
      }
    }
  }

  if (parsedDate && parsedDate.getTime() <= Date.now()) {
    errors.push("Appointment date and time must be in the future.");
  }
  if (!["in-person", "video"].includes(selectedVisitType)) {
    errors.push("visitType must be in-person or video.");
  }

  if (errors.length > 0) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    next(error);
    return;
  }

  request.appointmentDate = parsedDate;
  request.timeSlot = parsedTimeSlot;
  request.consultationType = selectedVisitType;
  next();
}

export default validateAppointment;
