import "dotenv/config";
import Appointment from "./models/Appointment.js";
import Doctor from "./models/Doctor.js";
import User from "./models/User.js";
import app from "./app.js";
import connectToDatabase from "./config/db.js";
import seedDoctors from "./config/seedDoctors.js";
import "./listeners/appointmentBookedListener.js";

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }

  await connectToDatabase();
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  await seedDoctors();

  app.listen(port, () => {
    console.log(`Backend server is running on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error("Could not start the backend server:", error.message);
  process.exit(1);
});
