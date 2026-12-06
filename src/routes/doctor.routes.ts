// Registers authenticated doctor and doctor-patient routes with payload validation.
import { Router } from "express";
import {
  createDoctor,
  deleteDoctor,
  getDoctor,
  listDoctorPatients,
  listDoctors,
  updateDoctor,
} from "../controllers/doctor.controller.js";
import {
  createPatientForDoctor,
  deletePatientForDoctor,
} from "../controllers/patient.controller.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { validateBody } from "../middleware/validateBody.js";
import { createDoctorSchema, updateDoctorSchema } from "../validators/doctor.js";
import { createPatientForDoctorSchema } from "../validators/patient.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.route("/").get(listDoctors).post(validateBody(createDoctorSchema), createDoctor);
router.post(
  "/:doctorId/patients",
  validateBody(createPatientForDoctorSchema),
  createPatientForDoctor,
);
router.get("/:id/patients", listDoctorPatients);
router.delete("/:id/patients/:patientId", deletePatientForDoctor);
router
  .route("/:id")
  .get(getDoctor)
  .patch(validateBody(updateDoctorSchema), updateDoctor)
  .delete(deleteDoctor);

export default router;
