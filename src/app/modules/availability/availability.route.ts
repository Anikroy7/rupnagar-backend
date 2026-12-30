import express from "express";
import httpStatus from "http-status";
import { z } from "zod";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { UserRole } from "../user/user.enums";
import { AvailabilityServices } from "./availability.service";

const router = express.Router();
const slot = z.object({ start: z.string(), end: z.string() });
const settingsSchema = z.object({
  body: z.object({
    slots: z.object({ morning: slot.optional(), noon: slot.optional(), evening: slot.optional() }).optional(),
    weeklyOff: z.array(z.number().int().min(0).max(6)).optional(),
    offSlots: z.array(z.enum(["morning", "noon", "evening"])).max(2, "Keep at least one time slot open").optional(),
  }),
});
const overrideSchema = z.object({
  body: z.object({
    closedAll: z.boolean().default(false),
    closedSlots: z.array(z.enum(["morning", "noon", "evening"])).default([]),
  }),
});

router.get(
  "/me",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const data = await AvailabilityServices.getOrCreate((req as any).user.userId);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Availability retrieved", data });
  }),
);

router.put(
  "/me",
  auth(UserRole.ARTIST),
  validateRequest(settingsSchema),
  catchAsync(async (req, res) => {
    const data = await AvailabilityServices.updateSettings((req as any).user.userId, req.body);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Availability saved", data });
  }),
);

router.put(
  "/me/date/:date",
  auth(UserRole.ARTIST),
  validateRequest(overrideSchema),
  catchAsync(async (req, res) => {
    const data = await AvailabilityServices.setDateOverride((req as any).user.userId, req.params.date, req.body);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Date updated", data });
  }),
);

// Public: day/slot status for a month (used by the artist calendar and the client booking page)
router.get(
  "/artist/:artistId",
  catchAsync(async (req, res) => {
    const month = String(req.query.month ?? "");
    const data = await AvailabilityServices.getMonthForArtist(req.params.artistId, month);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Availability retrieved", data });
  }),
);

export const AvailabilityRoutes = router;
