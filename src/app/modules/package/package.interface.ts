import { Model, Types } from "mongoose";

export enum PackageType {
  BASIC = "basic",
  PREMIUM = "premium",
  ULTIMATE = "ultimate",
}

export type TPackage = {
  type: PackageType;
  duration: string;
  price: number;
  artistId: Types.ObjectId | string;
};

export interface PackageModel extends Model<TPackage> {}
