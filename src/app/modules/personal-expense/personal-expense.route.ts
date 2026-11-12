import express from "express";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import { UserRole } from "../user/user.enums";
import { PersonalExpenseControllers } from "./personal-expense.controller";
import { PersonalExpenseValidation } from "./personal-expense.validation";

const router = express.Router();
const authenticatedRoles = [UserRole.ADMIN, UserRole.ARTIST, UserRole.CLIENT];

router.post(
  "/",
  auth(...authenticatedRoles),
  validateRequest(PersonalExpenseValidation.createPersonalExpenseValidationSchema),
  PersonalExpenseControllers.createPersonalExpense,
);

router.get(
  "/me",
  auth(...authenticatedRoles),
  PersonalExpenseControllers.getMyPersonalExpenses,
);

router.delete(
  "/:expenseId",
  auth(...authenticatedRoles),
  PersonalExpenseControllers.deletePersonalExpense,
);

export const PersonalExpenseRoutes = router;