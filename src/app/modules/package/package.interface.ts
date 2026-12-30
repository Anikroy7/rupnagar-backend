import { Model, Types } from "mongoose";

export enum PackageType {
  BASIC = "basic",
  PREMIUM = "premium",
  ULTIMATE = "ultimate",
}

export type TPackage = {
  type: PackageType;
  name?: string;
  services: string[];
  duration: string;
  price: number;
  artistId: Types.ObjectId | string;
};

export interface PackageModel extends Model<TPackage> {}
