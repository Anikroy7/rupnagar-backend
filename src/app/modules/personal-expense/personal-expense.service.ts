import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { PersonalExpense } from "./personal-expense.model";
import { TPersonalExpense } from "./personal-expense.interface";

const createPersonalExpenseIntoDB = async (
  userId: string,
  payload: Pick<TPersonalExpense, "purpose" | "price">,
) => {
  const expense = await PersonalExpense.create({ ...payload, userId });

  if (!expense) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to create expense");
  }

  return expense;
};

const getPersonalExpensesFromDB = async (userId: string) => {
  return PersonalExpense.find({ userId })
    .select("-userId -__v")
    .sort({ createdAt: -1 });
};

const deletePersonalExpenseFromDB = async (expenseId: string, userId: string) => {
  const expense = await PersonalExpense.findOneAndDelete({
    _id: expenseId,
    userId,
  });

  if (!expense) {
    throw new AppError(httpStatus.NOT_FOUND, "Expense not found");
  }

  return expense;
};

export const PersonalExpenseServices = {
  createPersonalExpenseIntoDB,
  getPersonalExpensesFromDB,
  deletePersonalExpenseFromDB,
};