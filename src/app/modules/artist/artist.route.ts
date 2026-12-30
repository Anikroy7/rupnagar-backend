import express from "express";
import httpStatus from "http-status";
import { Types } from "mongoose";
import AppError from "../../errors/AppError";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { User } from "../user/user.model";
import { UserRole } from "../user/user.enums";
import { ArtistCategory } from "../artist-category/artist-category.model";
import { ArtistProfile } from "../artist-profile/artist-profile.model";
import { Package } from "../package/package.model";

const router = express.Router();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Public browse. Only artists who finished setup (>=1 category and >=1 package) are listed.
router.get(
  "/",
  catchAsync(async (req, res) => {
    const q = req.query as Record<string, string>;
    const page = Math.max(Number(q.page) || 1, 1);
    const limit = Math.min(Math.max(Number(q.limit) || 12, 1), 50);

    const userMatch: Record<string, unknown> = { role: UserRole.ARTIST, status: "active", isDeleted: { $ne: true } };
    if (q.location?.trim()) userMatch.address = new RegExp(esc(q.location.trim()), "i");

    const minPrice = q.minPrice !== undefined && q.minPrice !== "" ? Number(q.minPrice) : undefined;
    const maxPrice = q.maxPrice !== undefined && q.maxPrice !== "" ? Number(q.maxPrice) : undefined;
    const priceMatch: Record<string, number> = {};
    if (minPrice !== undefined && !Number.isNaN(minPrice)) priceMatch.$gte = minPrice;
    if (maxPrice !== undefined && !Number.isNaN(maxPrice)) priceMatch.$lte = maxPrice;

    const sort: Record<string, 1 | -1> =
      q.sort === "price_asc" ? { priceFrom: 1 } : q.sort === "price_desc" ? { priceFrom: -1 } : { createdAt: -1 };

    const pipeline: any[] = [
      { $match: userMatch },
      { $lookup: { from: "packages", localField: "_id", foreignField: "artistId", as: "packages" } },
      { $lookup: { from: "artistcategories", localField: "_id", foreignField: "artistId", as: "cats" } },
      { $lookup: { from: "artistprofiles", localField: "_id", foreignField: "artistId", as: "profile" } },
      { $match: { "packages.0": { $exists: true }, "cats.0": { $exists: true } } },
      {
        $addFields: {
          priceFrom: { $min: "$packages.price" },
          categories: "$cats.name",
          portfolioCount: { $size: { $ifNull: [{ $first: "$profile.portfolio" }, []] } },
          coverImage: { $arrayElemAt: [{ $ifNull: [{ $arrayElemAt: ["$profile.portfolio.url", 0] }, []] }, 0] },
        },
      },
    ];
    // one search box covers the artist name, area and services
    if (q.search?.trim()) {
      const rx = new RegExp(esc(q.search.trim()), "i");
      pipeline.push({ $match: { $or: [{ name: rx }, { address: rx }, { categories: rx }] } });
    }
    if (q.category?.trim()) {
      pipeline.push({ $match: { categories: { $regex: `^${esc(q.category.trim())}$`, $options: "i" } } });
    }
    if (Object.keys(priceMatch).length) pipeline.push({ $match: { priceFrom: priceMatch } });
    pipeline.push(
      { $sort: sort },
      {
        $facet: {
          data: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                name: 1, address: 1, profileImage: 1, priceFrom: 1, categories: 1, coverImage: 1,
                portfolioCount: 1, bio: { $first: "$profile.bio" }, headline: { $first: "$profile.headline" },
              },
            },
          ],
          total: [{ $count: "n" }],
        },
      },
    );

    const [result] = await User.aggregate(pipeline);
    const total = result?.total?.[0]?.n ?? 0;
    res.status(httpStatus.OK).json({
      success: true,
      statusCode: httpStatus.OK,
      message: "Artists retrieved",
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
      data: result?.data ?? [],
    });
  }),
);

// Featured artists for the landing page: finished profiles, most bookings first, then newest.
router.get(
  "/featured",
  catchAsync(async (req, res) => {
    const limit = Math.min(Math.max(Number((req.query as Record<string, string>).limit) || 5, 1), 12);
    const data = await User.aggregate([
      { $match: { role: UserRole.ARTIST, status: "active", isDeleted: { $ne: true } } },
      { $lookup: { from: "packages", localField: "_id", foreignField: "artistId", as: "packages" } },
      { $lookup: { from: "artistcategories", localField: "_id", foreignField: "artistId", as: "cats" } },
      { $match: { "packages.0": { $exists: true }, "cats.0": { $exists: true } } },
      { $lookup: { from: "artistprofiles", localField: "_id", foreignField: "artistId", as: "profile" } },
      {
        $lookup: {
          from: "bookings",
          let: { id: "$_id" },
          pipeline: [{ $match: { $expr: { $eq: ["$artistId", "$id"] }, active: true } }, { $count: "n" }],
          as: "bk",
        },
      },
      {
        $addFields: {
          bookingCount: { $ifNull: [{ $first: "$bk.n" }, 0] },
          priceFrom: { $min: "$packages.price" },
          categories: "$cats.name",
          coverImage: { $arrayElemAt: [{ $ifNull: [{ $arrayElemAt: ["$profile.portfolio.url", 0] }, []] }, 0] },
        },
      },
      { $sort: { bookingCount: -1, createdAt: -1 } },
      { $limit: limit },
      { $project: { name: 1, address: 1, profileImage: 1, priceFrom: 1, categories: 1, coverImage: 1, bookingCount: 1 } },
    ]);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Featured artists", data });
  }),
);

router.get(
  "/:id",
  catchAsync(async (req, res) => {
    if (!Types.ObjectId.isValid(req.params.id)) throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
    const user = await User.findOne({
      _id: req.params.id, role: UserRole.ARTIST, status: "active", isDeleted: { $ne: true },
    }).select("name address profileImage createdAt");
    if (!user) throw new AppError(httpStatus.NOT_FOUND, "Artist not found");
    const [profile, categories, packages] = await Promise.all([
      ArtistProfile.findOne({ artistId: user._id }),
      ArtistCategory.find({ artistId: user._id }).select("name"),
      Package.find({ artistId: user._id }).select("type name services duration price"),
    ]);
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Artist retrieved",
      data: {
        _id: user._id, name: user.name, address: user.address, profileImage: user.profileImage,
        joinedAt: (user as any).createdAt,
        bio: profile?.bio ?? "", headline: profile?.headline ?? "", experience: profile?.experience ?? "",
        worksAt: profile?.worksAt ?? [], travelFee: profile?.travelFee ?? 0, brands: profile?.brands ?? [],
        acceptingBookings: profile?.acceptingBookings !== false,
        portfolio: profile?.portfolio ?? [],
        categories: categories.map((c) => c.name),
        packages,
      },
    });
  }),
);

export const ArtistRoutes = router;
