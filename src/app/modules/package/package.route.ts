import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { PackageControllers } from "./package.controller";
import { PackageValidation } from "./package.validation";
import { UserRole } from "../user/user.enums";

const router = express.Router();

router.post(
  "/create",
  auth(UserRole.ARTIST),
  validateRequest(PackageValidation.createPackageValidationSchema),
  PackageControllers.createPackage,
);

// public: clients browse an artist's packages
router.get("/artist/:artistId", PackageControllers.getPackagesByArtistId);

router.put(
  "/:packageId",
  auth(UserRole.ADMIN, UserRole.ARTIST),
  validateRequest(PackageValidation.updatePackageValidationSchema),
  PackageControllers.updatePackage,
);

export const PackageRoutes = router;
