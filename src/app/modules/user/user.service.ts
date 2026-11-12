import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { TUser } from "./user.interface";
import { User } from "./user.model";
import bcrypt from "bcrypt";
import config from "../../config";
import { renderVerifyEmailTemplate } from "../../utils/emailTemplates/verifyEmailTemplate";
import { sendEmail } from "../../utils/sendEmail";
import { createToken } from "../auth/auth.utils";

const createUserIntoDB = async (payload: TUser) => {
  const newUser = await User.create(payload);
  if (!newUser) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to create user");
  }

  const verificationToken = createToken(
    {
      userId: newUser._id,
      email: newUser.email,
      role: newUser.role,
    },
    config.jwt_access_secret as string,
    "10m",
  );

  const verifyURL = `${config.client_base_url}/verify-email/?email=${newUser.email}&token=${verificationToken}`;
  const verificationHTML = renderVerifyEmailTemplate(verifyURL, newUser.name);

  await sendEmail({
    to: newUser.email,
    subject: "Verify your email for your Rupnagar account",
    html: verificationHTML,
  });

  return newUser;
};
const getUserFromDB = async (_id: string) => {
  const user = await User.findById(_id);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  return user;
};
const updateUserIntoDB = async (_id: string, payload: TUser) => {
  const user = await User.findById(_id);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  if (payload.password) {
    payload.password = await bcrypt.hash(
      payload.password,
      Number(config.bcrypt_salt_rounds),
    );
  }
  const updatedData = {
    ...user.toObject(),
    ...payload,
  };
  const updatedUser = await User.findByIdAndUpdate(_id, updatedData, {
    new: true,
    runValidators: true,
    select: "-createdAt -updatedAt -__v",
  });
  return updatedUser;
};

const getAllUsersFromDB = async () => {
  const users = await User.find({ isDeleted: { $ne: true } }).populate({
    path: 'followers',
    select: 'name profileImage',
  }).populate({
    path: 'following',
    select: 'name profileImage',
  }).select(
    "-createdAt -updatedAt -__v",
  );
  return users;
};
const getGroupUsersInfoFromDB = async (ids: string[]) => {
  const users = await User.find({
    '_id': {
      $in: ids
    }
  });
  return users
};
const addUserFollwers = async (userId: string, followingId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  const follwingUser = await User.findById(followingId);
  if (!follwingUser) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the following user");
  }
  const updatedUser = await User.updateOne({ _id: followingId }, { $push: { following: userId } });
  await User.updateOne({ _id: userId }, { $push: { followers: followingId } });
  return updatedUser;
};



const deleteUserFollwers = async (userId: string, followingId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  const follwingUser = await User.findById(followingId);
  if (!follwingUser) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the following user");
  }
  const updatedUser = await User.updateOne({ _id: followingId }, { $pull: { following: userId } });
  await User.updateOne({ _id: userId }, { $pull: { followers: followingId } });

  return updatedUser;
};
export const UserServices = {
  createUserIntoDB,
  getUserFromDB,
  updateUserIntoDB,
  addUserFollwers,
  getAllUsersFromDB,
  deleteUserFollwers,
  getGroupUsersInfoFromDB
};
