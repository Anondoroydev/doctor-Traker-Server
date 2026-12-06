// Maps authentication endpoints and protects access to the current-user endpoint.
import { Router } from "express";
import { getCurrentUser, login, logout } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { validateBody } from "../middleware/validateBody.js";
import { loginSchema } from "../validators/auth.js";

const router = Router();

router.post("/login", validateBody(loginSchema), login);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;
