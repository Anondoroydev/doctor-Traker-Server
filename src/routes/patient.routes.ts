// Registers authenticated patient record routes and validates mutation payloads.
import { Router } from "express";
import {
  createPatient,
  deletePatient,
  getPatient,
  listPatients,
  updatePatient,
} from "../controllers/patient.controller.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { validateBody } from "../middleware/validateBody.js";
import { createPatientSchema, updatePatientSchema } from "../validators/patient.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.route("/").get(listPatients).post(validateBody(createPatientSchema), createPatient);
router
  .route("/:id")
  .get(getPatient)
  .patch(validateBody(updatePatientSchema), updatePatient)
  .delete(deletePatient);

export default router;
