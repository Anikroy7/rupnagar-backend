import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { SkillControllers } from "./skill.controller";
import { SkillValidation } from "./skill.validation";
import { UserRole } from "../user/user.enums";

const router = express.Router();

router.post(
  "/create",
  auth(UserRole.ADMIN, UserRole.ARTIST),
  validateRequest(SkillValidation.createSkillValidationSchema),
  SkillControllers.createSkill,
);

router.get(
  "/artist/:artistId",
  auth(UserRole.ADMIN, UserRole.CLIENT, UserRole.ARTIST),
  SkillControllers.getSkillsByArtistId,
);

router.delete(
  "/:skillId",
  auth(UserRole.ADMIN, UserRole.ARTIST),
  SkillControllers.deleteSkill,
);

export const SkillRoutes = router;
