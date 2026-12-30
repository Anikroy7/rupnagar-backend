import express from "express";
import httpStatus from "http-status";
import { Schema, Types, model } from "mongoose";
import AppError from "../../errors/AppError";
import auth from "../../middlewares/auth";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { ArtistCategory } from "../artist-category/artist-category.model";
import { Package } from "../package/package.model";
import { UserRole } from "../user/user.enums";
import { User } from "../user/user.model";

const savedSchema = new Schema(
  {
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
savedSchema.index({ clientId: 1, artistId: 1 }, { unique: true });
export const SavedArtist = model("SavedArtist", savedSchema);

const router = express.Router();
const validId = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
};

router.get(
  "/",
  auth(UserRole.CLIENT),
  catchAsync(async (req, res) => {
    const clientId = (req as any).user.userId;
    const saved = await SavedArtist.find({ clientId }).sort({ createdAt: -1 });
    const ids = saved.map((s) => s.artistId);
    const [users, cats, pkgs] = await Promise.all([
      User.find({ _id: { $in: ids }, status: "active", isDeleted: { $ne: true } }).select("name address profileImage"),
      ArtistCategory.find({ artistId: { $in: ids } }).select("artistId name"),
      Package.find({ artistId: { $in: ids } }).select("artistId price"),
    ]);
    const data = saved
      .map((s) => {
        const u = users.find((x) => String(x._id) === String(s.artistId));
        if (!u) return null;
        const prices = pkgs.filter((p) => String(p.artistId) === String(u._id)).map((p) => p.price);
        return {
          _id: u._id, name: u.name, address: u.address, profileImage: u.profileImage,
          categories: cats.filter((c) => String(c.artistId) === String(u._id)).map((c) => c.name),
          priceFrom: prices.length ? Math.min(...prices) : 0,
        };
      })
      .filter(Boolean);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Saved artists", data });
  }),
);

router.get(
  "/ids",
  auth(UserRole.CLIENT),
  catchAsync(async (req, res) => {
    const saved = await SavedArtist.find({ clientId: (req as any).user.userId }).select("artistId");
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Saved ids", data: saved.map((s) => String(s.artistId)) });
  }),
);

router.put(
  "/:artistId",
  auth(UserRole.CLIENT),
  catchAsync(async (req, res) => {
    validId(req.params.artistId);
    const artist = await User.findOne({ _id: req.params.artistId, role: UserRole.ARTIST, isDeleted: { $ne: true } });
    if (!artist) throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
    await SavedArtist.updateOne(
      { clientId: (req as any).user.userId, artistId: artist._id },
      { $setOnInsert: { clientId: (req as any).user.userId, artistId: artist._id } },
      { upsert: true },
    );
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Artist saved", data: null });
  }),
);

router.delete(
  "/:artistId",
  auth(UserRole.CLIENT),
  catchAsync(async (req, res) => {
    validId(req.params.artistId);
    await SavedArtist.deleteOne({ clientId: (req as any).user.userId, artistId: req.params.artistId });
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Artist removed", data: null });
  }),
);

export const SavedArtistRoutes = router;
