import { Router } from "express";
import {
  getMyDoctor,
  listDoctors,
  updateDoctor,
} from "../controllers/doctorController.js";
import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

const router = Router();

router.get("/me", authenticate, authorize("doctor"), getMyDoctor);
router.get("/", listDoctors);
router.patch("/:id", authenticate, authorize("doctor"), updateDoctor);

export default router;
