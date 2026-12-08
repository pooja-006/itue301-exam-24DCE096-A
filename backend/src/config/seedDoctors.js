import Doctor from "../models/Doctor.js";

const doctors = [
  {
    name: "Dr. Asha Patel",
    email: "asha.patel@medislot.test",
    specialization: "Cardiology",
    consultationTypes: ["in-person", "video"],
    consultationFees: { "in-person": 700, video: 500 },
    isAvailable: true,
    availability: [
      { dayOfWeek: 1, startTime: "09:00", endTime: "17:00" },
      { dayOfWeek: 2, startTime: "09:00", endTime: "17:00" },
      { dayOfWeek: 3, startTime: "09:00", endTime: "17:00" },
      { dayOfWeek: 4, startTime: "09:00", endTime: "17:00" },
      { dayOfWeek: 5, startTime: "09:00", endTime: "17:00" },
    ],
  },
  {
    name: "Dr. Rohan Shah",
    email: "rohan.shah@medislot.test",
    specialization: "Dermatology",
    consultationTypes: ["in-person", "video"],
    consultationFees: { "in-person": 600, video: 450 },
    isAvailable: true,
    availability: [
      { dayOfWeek: 1, startTime: "10:00", endTime: "16:00" },
      { dayOfWeek: 2, startTime: "10:00", endTime: "16:00" },
      { dayOfWeek: 3, startTime: "10:00", endTime: "16:00" },
      { dayOfWeek: 4, startTime: "10:00", endTime: "16:00" },
      { dayOfWeek: 5, startTime: "10:00", endTime: "16:00" },
    ],
  },
  {
    name: "Dr. Mira Desai",
    email: "mira.desai@medislot.test",
    specialization: "Pediatrics",
    consultationTypes: ["in-person"],
    consultationFees: { "in-person": 550 },
    isAvailable: false,
    availability: [],
  },
];

async function seedDoctors() {
  for (const doctor of doctors) {
    await Doctor.updateOne(
      { email: doctor.email },
      { $setOnInsert: doctor },
      { upsert: true, runValidators: true },
    );
  }

  console.log("Doctor seed data is ready.");
}

export default seedDoctors;
