import { Schema, model } from "mongoose";
import { TSkill, SkillModel } from "./skill.interface";

const skillSchema = new Schema<TSkill, SkillModel>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    artistId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

export const Skill = model<TSkill, SkillModel>("Skill", skillSchema);
