import mongoose from "mongoose";

function appointmentValidator(request, response, next) {
  const { doctorId, appointmentDate, consultationType } = request.body;
  const errors = [];

  if (!mongoose.isValidObjectId(doctorId)) {
    errors.push("doctorId must be a valid doctor ID.");
  }

  const parsedDate = new Date(appointmentDate);
  if (
    typeof appointmentDate !== "string" ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getTime() <= Date.now()
  ) {
    errors.push("appointmentDate must be a valid future date and time.");
  }

  if (!["in-person", "video"].includes(consultationType)) {
    errors.push("consultationType must be in-person or video.");
  }

  if (errors.length > 0) {
    const error = new Error("Appointment details are invalid.");
    error.statusCode = 400;
    error.details = errors;
    next(error);
    return;
  }

  request.appointmentDate = parsedDate;
  next();
}

export default appointmentValidator;
