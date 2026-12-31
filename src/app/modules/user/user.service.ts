import httpStatus from "http-status";
import bcrypt from "bcrypt";
import AppError from "../../errors/AppError";
import config from "../../config";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../../utils/cloudinaryUpload";
import { paginationHelper } from "../../utils/paginationHelpers";
import { TUser } from "./user.interface";
import { User } from "./user.model";
import { UserRole, UserStatus } from "./user.enums";

const createUserIntoDB = async (payload: TUser) => {
  // Only whitelisted fields are taken from the client; privileged fields are forced.
  const existing = await User.findOne({ email: payload.email.toLowerCase().trim() });
  if (existing) {
    throw new AppError(httpStatus.CONFLICT, "An account with this email already exists");
  }

  const newUser = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase().trim(),
    password: payload.password,
    phone: payload.phone,
    address: payload.address?.trim() ?? "",
    profileImage: payload.profileImage || "",
    role: payload.role === UserRole.ARTIST ? UserRole.ARTIST : UserRole.CLIENT,
    status: UserStatus.ACTIVE,
    isDeleted: false,
    // the email must be verified before the first sign in
    isVerified: false,
  });

  return { _id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role, isVerified: newUser.isVerified };
};

const getUserFromDB = async (_id: string) => {
  const user = await User.findById(_id);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  return user;
};

const updateUserIntoDB = async (
  _id: string,
  payload: Partial<Pick<TUser, "name" | "phone" | "address" | "profileImage" | "password">>,
) => {
  const user = await User.findById(_id);
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Can't find the user");
  }
  const data: Record<string, unknown> = {};
  for (const key of ["name", "phone", "address", "profileImage"] as const) {
    if (payload[key] !== undefined) data[key] = payload[key];
  }
  if (payload.password) {
    data.password = await bcrypt.hash(payload.password, Number(config.bcrypt_salt_rounds));
  }
  return User.findByIdAndUpdate(_id, data, {
    new: true,
    runValidators: true,
    select: "-createdAt -updatedAt -__v",
  });
};

// One picture per user: a new upload replaces the old file. The returned url carries a version, so browsers do not show a cached one.
const photoFolder = (userId: string) => `rooplipi/profile/${userId}`;
const PHOTO_ID = "photo";

const setPhoto = async (userId: string, file?: Express.Multer.File) => {
  if (!file) throw new AppError(httpStatus.BAD_REQUEST, "Please choose an image");
  const { url } = await uploadBufferToCloudinary(file.buffer, photoFolder(userId), PHOTO_ID);
  await User.updateOne({ _id: userId }, { profileImage: url });
  return { profileImage: url };
};

const removePhoto = async (userId: string) => {
  await User.updateOne({ _id: userId }, { profileImage: "" });
  await destroyCloudinaryImage(`${photoFolder(userId)}/${PHOTO_ID}`);
  return { profileImage: "" };
};

const getAllUsersFromDB = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = paginationHelper.calculatePagination({
    page: Number(query.page),
    limit: Number(query.limit),
  });
  const filter: Record<string, unknown> = { isDeleted: { $ne: true } };
  if (query.role && Object.values(UserRole).includes(query.role as UserRole)) {
    filter.role = query.role;
  }
  if (typeof query.search === "string" && query.search.trim()) {
    const rx = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { address: rx }];
  }
  const [data, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select("-__v"),
    User.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
};

export const UserServices = {
  createUserIntoDB,
  getUserFromDB,
  updateUserIntoDB,
  setPhoto,
  removePhoto,
  getAllUsersFromDB,
};
