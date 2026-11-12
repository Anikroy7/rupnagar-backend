import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { UserRole } from "../user/user.enums";
import { User } from "../user/user.model";
import { TSkill } from "./skill.interface";
import { Skill } from "./skill.model";

const createSkillIntoDB = async (payload: TSkill) => {
  const user = await User.findById(payload.artistId);

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
  }

  if (user.role !== UserRole.ARTIST) {
    throw new AppError(httpStatus.BAD_REQUEST, "Only artist accounts can add skills");
  }

  const skill = await Skill.create(payload);

  if (!skill) {
    throw new AppError(httpStatus.BAD_REQUEST, "Failed to create skill");
  }

  return skill;
};

const getSkillsByArtistIdFromDB = async (artistId: string) => {
  const skills = await Skill.find({ artistId }).select("-createdAt -updatedAt -__v");

  return skills;
};

const deleteSkillFromDB = async (skillId: string, artistId?: string) => {
  const skill = await Skill.findById(skillId);

  if (!skill) {
    throw new AppError(httpStatus.NOT_FOUND, "Skill not found");
  }

  if (artistId && skill.artistId.toString() !== artistId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not allowed to delete this skill",
    );
  }

  const deletedSkill = await Skill.findByIdAndDelete(skillId);

  return deletedSkill;
};

export const SkillServices = {
  createSkillIntoDB,
  getSkillsByArtistIdFromDB,
  deleteSkillFromDB,
};
