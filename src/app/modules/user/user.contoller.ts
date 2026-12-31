import httpStatus from "http-status";
import sendResponse from "../../utils/sendResponse";
import catchAsync from "../../utils/catchAsync";
import { UserServices } from "./user.service";

const createUser = catchAsync(async (req, res) => {
  const result = await UserServices.createUserIntoDB(req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "User registered successfully",
    data: result,
  });
});

const getUser = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await UserServices.getUserFromDB(userId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "User profile retrieved successfully",
    data: result,
  });
});

const updateUser = catchAsync(async (req, res) => {
  const { userId } = (req as any).user;
  const result = await UserServices.updateUserIntoDB(userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Profile updated successfully",
    data: result,
  });
});

const uploadPhoto = catchAsync(async (req, res) => {
  const result = await UserServices.setPhoto((req as any).user.userId, req.file);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Photo updated", data: result });
});

const removePhoto = catchAsync(async (req, res) => {
  const result = await UserServices.removePhoto((req as any).user.userId);
  sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Photo removed", data: result });
});

const updateSingleUser = catchAsync(async (req, res) => {
  const result = await UserServices.updateUserIntoDB(req.params.userId, req.body);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Profile updated successfully",
    data: result,
  });
});

const getAllUsers = catchAsync(async (req, res) => {
  const { data, meta } = await UserServices.getAllUsersFromDB(req.query);
  res.status(httpStatus.OK).json({
    success: true,
    statusCode: httpStatus.OK,
    message: "Users retrieved successfully",
    meta,
    data,
  });
});

export const UserControllers = {
  createUser,
  getUser,
  updateUser,
  getAllUsers,
  updateSingleUser,
  uploadPhoto,
  removePhoto,
};
