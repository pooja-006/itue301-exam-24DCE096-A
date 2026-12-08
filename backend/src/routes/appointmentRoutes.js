import { Router } from "express";
import {
  cancelAppointment,
  createAppointment,
  listMyAppointments,
  updateAppointmentStatus,
} from "../controllers/appointmentController.js";
import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";
import appointmentValidator from "../middleware/appointmentValidator.js";

const router = Router();

router.use(authenticate);
router.post(
  "/",
  authorize("patient"),
  appointmentValidator,
  createAppointment,
);
router.get("/my", authorize("patient", "doctor"), listMyAppointments);
router.patch("/:id/cancel", authorize("patient"), cancelAppointment);
router.patch("/:id/status", authorize("doctor"), updateAppointmentStatus);

export default router;
