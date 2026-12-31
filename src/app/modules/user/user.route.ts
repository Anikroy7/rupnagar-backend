import express from "express";
import { UserControllers } from "../user/user.contoller";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { memoryUploader } from "../../utils/memoryUploader";
import {
  createUserValidationSchema,
  updateUserValidationSchema,
} from "./user.validation";
import { UserRole } from "./user.enums";

const router = express.Router();

router.post(
  "/create",
  validateRequest(createUserValidationSchema),
  UserControllers.createUser,
);

router.get("/", auth(UserRole.ADMIN), UserControllers.getAllUsers);

router.get(
  "/me",
  auth(UserRole.ADMIN, UserRole.CLIENT, UserRole.ARTIST),
  UserControllers.getUser,
);

router.put(
  "/me",
  auth(UserRole.ADMIN, UserRole.CLIENT, UserRole.ARTIST),
  validateRequest(updateUserValidationSchema),
  UserControllers.updateUser,
);

router.post("/me/photo", auth(), memoryUploader.single("image"), UserControllers.uploadPhoto);
router.delete("/me/photo", auth(), UserControllers.removePhoto);

router.put(
  "/:userId",
  auth(UserRole.ADMIN),
  validateRequest(updateUserValidationSchema),
  UserControllers.updateSingleUser,
);

export const UsersRoutes = router;
