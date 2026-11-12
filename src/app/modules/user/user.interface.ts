import { Model } from "mongoose";
import { UserRole, UserStatus } from "./user.enums";


export type TUser = {
  name: string;
  email: string;
  password: string;
  phone: string;
  profileImage: string;
  address: string;
  role: UserRole;
  status: UserStatus;
  isDeleted: boolean;
  isVerified: boolean;
};

export interface UserModel extends Model<TUser> {
  isPasswordMatched(
    plainTextPassword: string,
    hashedPassword: string,
  ): Promise<boolean>;
}

export type TUserRole = UserRole;
