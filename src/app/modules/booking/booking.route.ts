import express from "express";
import httpStatus from "http-status";
import { z } from "zod";
import auth from "../../middlewares/auth";
import validateRequest from "../../middlewares/validateRequest";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { UserRole } from "../user/user.enums";
import { BookingServices } from "./booking.service";

const router = express.Router();

const createSchema = z.object({
  body: z.object({
    artistId: z.string().length(24),
    packageId: z.string().length(24),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    slot: z.enum(["morning", "noon", "evening"]),
    venue: z.string().trim().min(5, "Please enter the venue address").max(300),
  }),
});

router.post(
  "/",
  auth(UserRole.CLIENT),
  validateRequest(createSchema),
  catchAsync(async (req, res) => {
    const data = await BookingServices.createBooking((req as any).user.userId, req.body);
    sendResponse(res, { success: true, statusCode: httpStatus.CREATED, message: "Booking request sent", data });
  }),
);

router.get(
  "/my",
  auth(UserRole.CLIENT),
  catchAsync(async (req, res) => {
    const data = await BookingServices.getMyBookings((req as any).user.userId);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Bookings retrieved", data });
  }),
);

router.get(
  "/artist",
  auth(UserRole.ARTIST),
  catchAsync(async (req, res) => {
    const data = await BookingServices.getArtistBookings((req as any).user.userId);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Bookings retrieved", data });
  }),
);

router.get(
  "/",
  auth(UserRole.ADMIN),
  catchAsync(async (req, res) => {
    const { data, meta } = await BookingServices.getAllBookings(req.query);
    res.status(httpStatus.OK).json({ success: true, statusCode: httpStatus.OK, message: "Bookings retrieved", meta, data });
  }),
);

router.patch(
  "/:id/status",
  auth(UserRole.ARTIST, UserRole.CLIENT),
  validateRequest(z.object({ body: z.object({ action: z.enum(["accept", "decline", "complete", "cancel"]) }) })),
  catchAsync(async (req, res) => {
    const data = await BookingServices.changeStatus(req.params.id, (req as any).user, req.body.action);
    sendResponse(res, { success: true, statusCode: httpStatus.OK, message: "Booking updated", data });
  }),
);

export const BookingRoutes = router;
