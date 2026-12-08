import { Router } from "express";
import {
  cancelAppointment,
  createAppointment,
  listDoctorAppointments,
  listMyAppointments,
  updateAppointmentStatus,
} from "../controllers/appointmentController.js";
import authGuard from "../middleware/authGuard.js";
import authorize from "../middleware/authorize.js";
import validateAppointment from "../middleware/validateAppointment.js";

const router = Router();

router.post(
  "/",
  validateAppointment,
  authGuard,
  authorize("patient"),
  createAppointment,
);
router.get("/my", authGuard, authorize("patient"), listMyAppointments);
router.get("/doctor", authGuard, authorize("doctor"), listDoctorAppointments);
router.patch("/:id/cancel", authGuard, authorize("patient"), cancelAppointment);
router.patch("/:id/status", authGuard, authorize("doctor"), updateAppointmentStatus);

export default router;
