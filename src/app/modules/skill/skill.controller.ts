import httpStatus from "http-status";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { SkillServices } from "./skill.service";

const createSkill = catchAsync(async (req, res) => {
  const result = await SkillServices.createSkillIntoDB(req.body);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Skill created successfully",
    data: result,
  });
});

const getSkillsByArtistId = catchAsync(async (req, res) => {
  const { artistId } = req.params;
  const result = await SkillServices.getSkillsByArtistIdFromDB(artistId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Skills retrieved successfully",
    data: result,
  });
});

const deleteSkill = catchAsync(async (req, res) => {
  const { skillId } = req.params;
  const { userId, role } = (req as any).user;

  const result = await SkillServices.deleteSkillFromDB(skillId, role === "admin" ? undefined : userId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Skill deleted successfully",
    data: result,
  });
});

export const SkillControllers = {
  createSkill,
  getSkillsByArtistId,
  deleteSkill,
};
