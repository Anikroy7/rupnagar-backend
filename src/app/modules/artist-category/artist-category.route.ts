import express from "express";
import httpStatus from "http-status";
import { z } from "zod";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import AppError from "../../errors/AppError";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { UserRole } from "../user/user.enums";
import { ArtistCategory } from "./artist-category.model";

const router = express.Router();
const MAX_CATEGORIES = 12;

const createSchema = z.object({ body: z.object({ name: z.string().trim().min(2).max(40) }) });

router.get(
  "/me",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const data = await ArtistCategory.find({ artistId: (req as any).user.userId })
      .sort({ createdAt: 1 })
      .select("name");
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Categories retrieved", data });
  }),
);

router.post(
  "/",
  auth(UserRole.ARTIST),
  validateRequest(createSchema),
  catchAsync(async (req, res) => {
    const artistId = (req as any).user.userId;
    const count = await ArtistCategory.countDocuments({ artistId });
    if (count >= MAX_CATEGORIES) {
      throw new AppError(httpStatus.BAD_REQUEST, `You can add up to ${MAX_CATEGORIES} categories`);
    }
    const data = await ArtistCategory.create({ artistId, name: req.body.name });
    sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Category added", data });
  }),
);

router.delete(
  "/:id",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const data = await ArtistCategory.findOneAndDelete({
      _id: req.params.id,
      artistId: (req as any).user.userId,
    });
    if (!data) throw new AppError(httpStatus.NOT_FOUND, "Category not found");
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Category removed", data });
  }),
);

export const ArtistCategoryRoutes = router;
