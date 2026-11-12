import { Model, Types } from "mongoose";

export type TSkill = {
  name: string;
  artistId: Types.ObjectId | string;
};

export interface SkillModel extends Model<TSkill> {}
