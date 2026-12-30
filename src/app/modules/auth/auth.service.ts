import httpStatus from "http-status";
import config from "../../config";
import AppError from "../../errors/AppError";
import { User } from "../user/user.model";
import { TLoginUser } from "./auth.interface";
import { createToken } from "./auth.utils";
import { sendEmail } from "../../utils/sendEmail";
import { JwtPayload } from "jsonwebtoken";
import jwt from 'jsonwebtoken';
import bcrypt from "bcrypt";


/**
 * Placeholder until verification emails are sent: every account accepts this code,
 * so it does NOT prove the email belongs to the user. Replace it with a random,
 * expiring, per-user code when email is connected.
 */
const DEMO_VERIFICATION_CODE = "123456";

const loginUser = async (payload: TLoginUser) => {
  //if the user is exist
  const user = await User.findOne({ email: payload.email }).select(
    "email password role isVerified status isDeleted"
  );

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Invalid crediantial!");
  }

  if (user.isDeleted || user.status === "blocked") {
    throw new AppError(httpStatus.FORBIDDEN, "This account is not active.");
  }

  //if the password is correct

  if (!(await User.isPasswordMatched(payload?.password, user?.password)))
    throw new AppError(httpStatus.FORBIDDEN, "Invalid crediantial!");

  // only after the password check, so strangers cannot probe the account state
  if (!user.isVerified) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Please verify your email before signing in.",
      "",
      "EMAIL_NOT_VERIFIED",
    );
  }

  //create token and sent to the client

  const newUser = await User.findOne({ email: payload.email }).select(
    "name email role profileImage phone address isVerified"
  );
  const jwtPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
    profileImage: newUser?.profileImage,
    name: newUser?.name,
    phone: newUser?.phone,
    address: newUser?.address,
    isVerified: newUser?.isVerified,
  };

  const refreshToken = createToken(
    jwtPayload,
    config.jwt_refresh_secret as string,
    config.jwt_refresh_expires_in as string
  );

  const accessToken = createToken(
    jwtPayload,
    config.jwt_access_secret as string,
    config.jwt_access_expires_in as string
  );

  return {
    accessToken,
    refreshToken,
    newUser,
  };
};

const forgetPasswod = async (payload: { email: string }) => {
  //if the user is exist
  const user = await User.findOne({ email: payload.email }).select(
    "email password role"
  );

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found with this email!");
  }

  const jwtPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
  };

  const accessToken = createToken(
    jwtPayload,
    config.jwt_access_secret as string,
    config.jwt_access_expires_in as string
  );

  const resetURl = `${config.send_email_ui_link}/reset-password/?email=${user.email}&token=${accessToken}`;
  const resetPasswordHTML = `
    <div style="font-family: Arial, sans-serif; padding: 24px;">
      <h2>Reset your password</h2>
      <p>We cannot simply send you your old password. A unique link to reset your password has been generated for you.</p>
      <p>To reset your password, click the button below:</p>
      <a href="${resetURl}" style="display: inline-block; background: black; color: white; padding: 10px 24px; text-decoration: none; border-radius: 50px; margin-top: 12px;">Reset Password</a>
    </div>
  `;

  await sendEmail({
    to: payload.email,
    subject: "Reset Password for car rental service",
    html: resetPasswordHTML,
  });

  return { resetURl };
};

const resetPasswod = async (payload: { email: string, newPassword: string }, token: string | undefined) => {
  // checking if the token is missing
  if (!token) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "You have no access to this route!",
    );
  }
  const decoded = jwt.verify(
    token,
    config.jwt_access_secret as string,
  ) as JwtPayload;

  const { email, userId } = decoded;
  if (email !== payload.email) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Something invalid happen",
    );
  }
  // //if the user is exist
  const user = await User.findOne({ email: payload.email }).select(
    "email password role"
  );

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Invalid crediantial!");
  }
  const newPassword = await bcrypt.hash(
    payload.newPassword,
    Number(config.bcrypt_salt_rounds),
  );

  const updateUser = await User.findByIdAndUpdate(userId, { password: newPassword })

  return updateUser;

}



const verifyEmail = async (
  payload: { email: string },
  token: string | undefined,
) => {
  if (!token) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "You have no access to this route!",
    );
  }

  const decoded = jwt.verify(
    token,
    config.jwt_access_secret as string,
  ) as JwtPayload;

  const { email, userId } = decoded;

  if (email !== payload.email) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Something invalid happen",
    );
  }

  const user = await User.findById(userId).select("email isVerified");

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found with this email!");
  }

  if (user.isVerified) {
    return {
      message: "Email already verified",
      isVerified: true,
    };
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { isVerified: true },
    { new: true },
  );

  return {
    message: "Email verified successfully",
    isVerified: updatedUser?.isVerified,
  };
};

const verifyCode = async (payload: { email: string; code: string }) => {
  if (payload.code !== DEMO_VERIFICATION_CODE) {
    throw new AppError(httpStatus.BAD_REQUEST, "That code is not correct. Please try again.");
  }
  const user = await User.findOneAndUpdate(
    { email: payload.email, isDeleted: { $ne: true } },
    { isVerified: true },
    { new: true },
  );
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "No account found with this email.");
  }
  return { email: user.email, isVerified: user.isVerified };
};

const refreshToken = async (token: string) => {
  // checking if the given token is valid
  const decoded = jwt.verify(
    token,
    config.jwt_refresh_secret as string
  ) as JwtPayload;

  const { email } = decoded;

  // checking if the user is exist
  const user = await User.findOne({ email: email });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found with this email!");
  }

  const jwtPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
    profileImage: user?.profileImage,
    name: user?.name,
    isVerified:user?.isVerified,
    phone: user?.phone,
    address: user?.address
  };

  const accessToken = createToken(
    jwtPayload,
    config.jwt_access_secret as string,
    config.jwt_access_expires_in as string
  );

  return {
    accessToken,
  };
};


export const AuthServices = {
  loginUser,
  forgetPasswod,
  resetPasswod,
  verifyEmail,
  verifyCode,
  refreshToken
};
