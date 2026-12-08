import eventEmitter from "../events/eventEmitter.js";

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function simulateSmsReminder(appointment) {
  const appointmentNumber = appointment.appointmentNumber;

  try {
    console.log(
      `SMS reminder started for ${appointmentNumber} at ${new Date().toISOString()}.`,
    );
    await wait(2000);
    console.log(
      `SMS reminder completed for ${appointmentNumber} at ${new Date().toISOString()}.`,
    );
  } catch (error) {
    console.error(
      `SMS reminder failed for ${appointmentNumber} at ${new Date().toISOString()}.`,
      error,
    );
  }
}

eventEmitter.on("appointment-booked", (appointment) => {
  void simulateSmsReminder(appointment).catch((error) => {
    console.error(
      `Appointment reminder listener failed at ${new Date().toISOString()}.`,
      error,
    );
  });
});
