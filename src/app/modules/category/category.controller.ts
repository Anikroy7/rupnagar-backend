import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { CategoryServices } from "./category.service";

const getCategories = catchAsync(async (req, res) => {
  // admins can ask for inactive ones too (?all=true)
  const all = req.query.all === "true" && (req as any).user?.role === "admin";
  const data = await CategoryServices.getCategories(!all);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Categories retrieved", data });
});

const createCategory = catchAsync(async (req, res) => {
  const data = await CategoryServices.createCategory(req.body.name);
  sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Category created", data });
});

const updateCategory = catchAsync(async (req, res) => {
  const data = await CategoryServices.updateCategory(req.params.id, req.body);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Category updated", data });
});

const deleteCategory = catchAsync(async (req, res) => {
  const data = await CategoryServices.deleteCategory(req.params.id);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Category deleted", data });
});

export const CategoryControllers = { getCategories, createCategory, updateCategory, deleteCategory };
