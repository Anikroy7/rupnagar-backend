import express from "express";
import httpStatus from "http-status";
import auth from "../../middlewares/auth";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { ArtistCategory } from "../artist-category/artist-category.model";
import { Booking } from "../booking/booking.model";
import { UserRole } from "../user/user.enums";
import { User } from "../user/user.model";

const router = express.Router();

const monthKeys = (n: number) => {
  const out: string[] = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(`${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
};

const lastDays = (n: number) => {
  const out: string[] = [];
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
  for (let i = n - 1; i >= 0; i--) out.push(fmt.format(new Date(Date.now() - i * 86400000)));
  return out;
};

router.get(
  "/stats",
  auth(UserRole.ADMIN),
  catchAsync(async (_req, res) => {
    const months = monthKeys(12);
    const days = lastDays(30);
    const since = new Date(Date.UTC(Number(months[0].slice(0, 4)), Number(months[0].slice(5)) - 1, 1));

    const [roleCounts, signups, bookingTotals, byStatus, bookingsByMonth, bookingsByDay, topCategories] =
      await Promise.all([
        User.aggregate([{ $match: { isDeleted: { $ne: true } } }, { $group: { _id: "$role", n: { $sum: 1 } } }]),
        User.aggregate([
          { $match: { createdAt: { $gte: since }, isDeleted: { $ne: true } } },
          {
            $group: {
              _id: { m: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, role: "$role" },
              n: { $sum: 1 },
            },
          },
        ]),
        Booking.aggregate([
          { $match: { status: { $ne: "cancelled" } } },
          { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: "$advancePaid" }, gross: { $sum: "$total" } } },
        ]),
        Booking.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
        Booking.aggregate([
          { $match: { createdAt: { $gte: since } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, n: { $sum: 1 }, amount: { $sum: "$total" } } },
        ]),
        Booking.aggregate([
          { $match: { createdAt: { $gte: new Date(Date.now() - 31 * 86400000) } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Dhaka" } }, n: { $sum: 1 } } },
        ]),
        ArtistCategory.aggregate([
          { $group: { _id: { $toLower: "$name" }, name: { $first: "$name" }, n: { $sum: 1 } } },
          { $sort: { n: -1 } },
          { $limit: 6 },
        ]),
      ]);

    const roles = Object.fromEntries(roleCounts.map((r) => [r._id, r.n]));
    const signupMap = new Map(signups.map((s) => [`${s._id.m}|${s._id.role}`, s.n]));
    const monthMap = new Map(bookingsByMonth.map((b) => [b._id, b]));
    const dayMap = new Map(bookingsByDay.map((b) => [b._id, b.n]));

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Stats retrieved",
      data: {
        totals: {
          users: (roles.client ?? 0) + (roles.artist ?? 0) + (roles.admin ?? 0),
          clients: roles.client ?? 0,
          artists: roles.artist ?? 0,
          bookings: bookingTotals[0]?.count ?? 0,
          revenue: bookingTotals[0]?.revenue ?? 0,
          gross: bookingTotals[0]?.gross ?? 0,
        },
        userGrowth: months.map((m) => ({
          month: m,
          clients: signupMap.get(`${m}|client`) ?? 0,
          artists: signupMap.get(`${m}|artist`) ?? 0,
        })),
        ordersByMonth: months.map((m) => ({ month: m, orders: monthMap.get(m)?.n ?? 0, amount: monthMap.get(m)?.amount ?? 0 })),
        ordersByDay: days.map((d) => ({ date: d, orders: dayMap.get(d) ?? 0 })),
        statusBreakdown: byStatus.map((s) => ({ status: s._id, count: s.n })),
        topCategories: topCategories.map((c) => ({ name: c.name, artists: c.n })),
      },
    });
  }),
);

export const AdminRoutes = router;
