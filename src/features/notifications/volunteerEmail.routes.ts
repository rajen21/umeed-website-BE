import { Router } from "express";
import { VolunteerEmailController } from "./volunteerEmail.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { requireAdmin } from "../../middleware/role.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { sendVolunteerEmailSchema } from "../../validators/notification.validator.js";

const router = Router();

router.post(
  "/send-email",
  requireAuth,
  requireAdmin,
  validate(sendVolunteerEmailSchema),
  VolunteerEmailController.sendVolunteerEmail,
);

export default router;
