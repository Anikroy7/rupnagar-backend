import express, { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import config from "../../config";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "../user/user.enums";
import { CategoryControllers } from "./category.controller";

const router = express.Router();

const nameSchema = z.string().trim().min(2).max(40);
const createSchema = z.object({ body: z.object({ name: nameSchema }) });
const updateSchema = z.object({
  body: z.object({ name: nameSchema.optional(), isActive: z.boolean().optional() }),
});

// optional auth: lets admins request inactive categories, everyone else stays anonymous
const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (token) {
    try {
      (req as any).user = jwt.verify(token, config.jwt_access_secret as string);
    } catch {
      /* ignore invalid token on a public route */
    }
  }
  next();
};

router.get("/", optionalAuth, CategoryControllers.getCategories);
router.post("/", auth(UserRole.ADMIN), validateRequest(createSchema), CategoryControllers.createCategory);
router.patch("/:id", auth(UserRole.ADMIN), validateRequest(updateSchema), CategoryControllers.updateCategory);
router.delete("/:id", auth(UserRole.ADMIN), CategoryControllers.deleteCategory);

export const CategoryRoutes = router;
