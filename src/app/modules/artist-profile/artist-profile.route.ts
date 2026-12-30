import express from "express";
import httpStatus from "http-status";
import { z } from "zod";
import AppError from "../../errors/AppError";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import catchAsync from "../../utils/catchAsync";
import { destroyCloudinaryImage, uploadBufferToCloudinary } from "../../utils/cloudinaryUpload";
import { memoryUploader } from "../../utils/memoryUploader";
import sendResponse from "../../utils/sendResponse";
import { ArtistCategory } from "../artist-category/artist-category.model";
import { Package } from "../package/package.model";
import { UserRole } from "../user/user.enums";
import { User } from "../user/user.model";
import { ArtistProfile, EXPERIENCE_LEVELS, WORK_PLACES } from "./artist-profile.model";

const router = express.Router();
const MAX_PORTFOLIO = 30;

const getOrCreate = async (artistId: string) =>
  (await ArtistProfile.findOne({ artistId })) ?? (await ArtistProfile.create({ artistId }));

export const buildMyProfile = async (artistId: string) => {
  const [user, profile, categories, packages] = await Promise.all([
    User.findById(artistId).select("name email phone address profileImage createdAt"),
    getOrCreate(artistId),
    ArtistCategory.find({ artistId }).sort({ createdAt: 1 }).select("name"),
    Package.find({ artistId }).select("type name services duration price"),
  ]);
  return {
    user,
    bio: profile.bio ?? "",
    headline: profile.headline ?? "",
    experience: profile.experience ?? "",
    worksAt: profile.worksAt ?? [],
    travelFee: profile.travelFee ?? 0,
    brands: profile.brands ?? [],
    acceptingBookings: profile.acceptingBookings !== false,
    portfolio: profile.portfolio,
    categories,
    packages,
    isSetupComplete: categories.length > 0 && packages.length > 0,
  };
};

router.get(
  "/me",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const data = await buildMyProfile((req as any).user.userId);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Profile retrieved", data });
  }),
);

const updateSchema = z.object({
  body: z
    .object({
      bio: z.string().max(600),
      headline: z.string().max(60),
      experience: z.enum(EXPERIENCE_LEVELS),
      worksAt: z.array(z.enum(WORK_PLACES)).max(2),
      travelFee: z.number().min(0).max(100000),
      brands: z.array(z.string().trim().min(1).max(40)).max(15),
      acceptingBookings: z.boolean(),
    })
    .partial(),
});

router.put(
  "/me",
  auth(UserRole.ARTIST),
  validateRequest(updateSchema),
  catchAsync(async (req, res) => {
    const artistId = (req as any).user.userId;
    await getOrCreate(artistId);
    // whitelist: only these fields may be changed (never portfolio / artistId)
    const keys = ["bio", "headline", "experience", "worksAt", "travelFee", "brands", "acceptingBookings"] as const;
    const patch: Record<string, unknown> = {};
    for (const k of keys) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (Array.isArray(patch.worksAt)) patch.worksAt = [...new Set(patch.worksAt as string[])];
    if (Array.isArray(patch.brands)) patch.brands = [...new Set(patch.brands as string[])];
    await ArtistProfile.updateOne({ artistId }, patch);
    const data = await buildMyProfile(artistId);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Profile saved", data });
  }),
);

router.post(
  "/photo",
  auth(UserRole.ARTIST),
  memoryUploader.single("image"),
  catchAsync(async (req, res) => {
    const artistId = (req as any).user.userId as string;
    if (!req.file) throw new AppError(httpStatus.BAD_REQUEST, "Please choose an image");
    const { url } = await uploadBufferToCloudinary(req.file.buffer, `rooplipi/profile/${artistId}`);
    await User.updateOne({ _id: artistId }, { profileImage: url });
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Photo updated", data: { profileImage: url } });
  }),
);

router.post(
  "/portfolio",
  auth(UserRole.ARTIST),
  memoryUploader.array("images", 10),
  catchAsync(async (req, res) => {
    const artistId = (req as any).user.userId as string;
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (!files.length) throw new AppError(httpStatus.BAD_REQUEST, "Please choose at least one image");

    const profile = await getOrCreate(artistId);
    if (profile.portfolio.length + files.length > MAX_PORTFOLIO) {
      throw new AppError(httpStatus.BAD_REQUEST, `Portfolio can hold up to ${MAX_PORTFOLIO} images`);
    }
    const uploaded = await Promise.all(
      files.map((f) => uploadBufferToCloudinary(f.buffer, `rooplipi/portfolio/${artistId}`)),
    );
    profile.portfolio.push(...uploaded);
    await profile.save();
    sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Images uploaded", data: profile.portfolio });
  }),
);

// publicId contains "/" so it is passed as a query param
router.delete(
  "/portfolio",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const artistId = (req as any).user.userId as string;
    const publicId = String(req.query.publicId ?? "");
    const profile = await getOrCreate(artistId);
    const item = profile.portfolio.find((p) => p.publicId === publicId);
    if (!item) throw new AppError(httpStatus.NOT_FOUND, "Image not found");
    await destroyCloudinaryImage(publicId);
    profile.portfolio = profile.portfolio.filter((p) => p.publicId !== publicId);
    await profile.save();
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Image removed", data: profile.portfolio });
  }),
);

export const ArtistProfileRoutes = router;
