import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { PersonalExpenseServices } from "./personal-expense.service";

const createPersonalExpense = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await PersonalExpenseServices.createPersonalExpenseIntoDB(
    userId,
    req.body,
  );

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Expense created successfully",
    data: result,
  });
});

const getMyPersonalExpenses = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await PersonalExpenseServices.getPersonalExpensesFromDB(userId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Expenses retrieved successfully",
    data: result,
  });
});

const deletePersonalExpense = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await PersonalExpenseServices.deletePersonalExpenseFromDB(
    req.params.expenseId,
    userId,
  );

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Expense deleted successfully",
    data: result,
  });
});

export const PersonalExpenseControllers = {
  createPersonalExpense,
  getMyPersonalExpenses,
  deletePersonalExpense,
};