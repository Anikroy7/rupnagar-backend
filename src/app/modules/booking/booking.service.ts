import crypto from "crypto";
import { Types } from "mongoose";
import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { paginationHelper } from "../../utils/paginationHelpers";
import { isValidDateString, todayInDhaka } from "../../utils/dhakaDate";
import { Availability, DEFAULT_SLOTS } from "../availability/availability.model";
import { computeDay } from "../availability/availability.service";
import { ArtistProfile } from "../artist-profile/artist-profile.model";
import { Package } from "../package/package.model";
import { User } from "../user/user.model";
import { UserRole } from "../user/user.enums";
import { Booking, TSlotKey } from "./booking.model";

const ADVANCE_RATE = 0.2;

const newCode = () => "RL-" + crypto.randomBytes(4).toString("hex").toUpperCase();

const createBooking = async (
  clientId: string,
  payload: { artistId: string; packageId: string; date: string; slot: TSlotKey; venue: string },
) => {
  const { artistId, packageId, date, slot } = payload;
  const venue = payload.venue.trim();
  if (!isValidDateString(date)) throw new AppError(httpStatus.BAD_REQUEST, "Invalid date");
  if (date < todayInDhaka()) throw new AppError(httpStatus.BAD_REQUEST, "You cannot book a past date");

  const artist = await User.findOne({ _id: artistId, role: UserRole.ARTIST, status: "active", isDeleted: false });
  if (!artist) throw new AppError(httpStatus.NOT_FOUND, "Artist not found");

  const profile = await ArtistProfile.findOne({ artistId }).select("acceptingBookings");
  if (profile && profile.acceptingBookings === false) {
    throw new AppError(httpStatus.CONFLICT, "This artist is not accepting new bookings right now.");
  }

  // price always comes from the DB, never from the client
  const pkg = await Package.findOne({ _id: packageId, artistId });
  if (!pkg) throw new AppError(httpStatus.NOT_FOUND, "Package not found for this artist");

  const av = await Availability.findOne({ artistId });
  const base = av ?? { slots: DEFAULT_SLOTS, weeklyOff: [] as number[], offSlots: [] as TSlotKey[], dateOverrides: [] };
  const existing = await Booking.find({ artistId, date, status: { $ne: "cancelled" } }).select("slot");
  const day = computeDay(
    { slots: base.slots, weeklyOff: base.weeklyOff, offSlots: base.offSlots, dateOverrides: base.dateOverrides },
    date,
    new Set(existing.map((b) => b.slot)),
  );
  const info = day.slots[slot];
  if (info.state !== "free") {
    throw new AppError(httpStatus.CONFLICT, "This slot is no longer available. Please pick another.");
  }

  const total = pkg.price;
  const advancePaid = Math.round(total * ADVANCE_RATE);
  try {
    return await Booking.create({
      code: newCode(),
      clientId,
      artistId,
      package: { packageId: pkg._id, type: pkg.type, name: pkg.name, price: pkg.price, duration: pkg.duration },
      date,
      slot,
      slotStart: info.start,
      slotEnd: info.end,
      total,
      advancePaid,
      remaining: total - advancePaid,
      paymentStatus: "paid", // demo: no gateway
      status: "pending",
      venue,
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      throw new AppError(httpStatus.CONFLICT, "This slot was just booked by someone else. Please pick another.");
    }
    throw err;
  }
};

const populated = (q: ReturnType<typeof Booking.find>) =>
  q.populate("clientId", "name email phone profileImage").populate("artistId", "name address profileImage");

const getMyBookings = async (clientId: string) =>
  populated(Booking.find({ clientId }).sort({ date: -1, createdAt: -1 }));

const getArtistBookings = async (artistId: string) =>
  populated(Booking.find({ artistId }).sort({ date: -1, createdAt: -1 }));

const getAllBookings = async (query: Record<string, unknown>) => {
  const { page, limit, skip } = paginationHelper.calculatePagination({
    page: Number(query.page),
    limit: Number(query.limit),
  });
  const filter: Record<string, unknown> = {};
  if (["pending", "confirmed", "cancelled", "completed"].includes(String(query.status))) filter.status = query.status;
  if (typeof query.date === "string" && isValidDateString(query.date)) filter.date = query.date;
  const [data, total] = await Promise.all([
    populated(Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)),
    Booking.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
};

type TAction = "accept" | "decline" | "complete" | "cancel";

/**
 * State machine:
 *  pending   -> confirmed (artist accept) | cancelled (artist decline, client cancel)
 *  confirmed -> completed (artist, once the day has come)
 * Cancelling frees the slot (active=false) and the advance is refunded in full.
 */
const changeStatus = async (bookingId: string, user: { userId: string; role: string }, action: TAction) => {
  const booking = Types.ObjectId.isValid(bookingId) ? await Booking.findById(bookingId) : null;
  if (!booking) throw new AppError(httpStatus.NOT_FOUND, "Booking not found");

  const isArtist = user.role === UserRole.ARTIST && String(booking.artistId) === user.userId;
  const isClient = user.role === UserRole.CLIENT && String(booking.clientId) === user.userId;
  if (!isArtist && !isClient) throw new AppError(httpStatus.FORBIDDEN, "You cannot change this booking");

  const bad = (msg: string) => new AppError(httpStatus.CONFLICT, msg);
  if (action === "accept") {
    if (!isArtist) throw new AppError(httpStatus.FORBIDDEN, "Only the artist can accept");
    if (booking.status !== "pending") throw bad("Only pending requests can be accepted");
    booking.status = "confirmed";
  } else if (action === "decline") {
    if (!isArtist) throw new AppError(httpStatus.FORBIDDEN, "Only the artist can decline");
    if (booking.status !== "pending") throw bad("Only pending requests can be declined");
    booking.status = "cancelled";
    booking.active = false;
    booking.cancelledBy = "artist";
  } else if (action === "cancel") {
    if (!isClient) throw new AppError(httpStatus.FORBIDDEN, "Only the client can cancel");
    if (booking.status !== "pending") throw bad("Only requests that are still pending can be cancelled");
    booking.status = "cancelled";
    booking.active = false;
    booking.cancelledBy = "client";
  } else {
    if (!isArtist) throw new AppError(httpStatus.FORBIDDEN, "Only the artist can complete a booking");
    if (booking.status !== "confirmed") throw bad("Only confirmed bookings can be completed");
    if (booking.date > todayInDhaka()) throw bad("You can complete a booking only on or after the service day");
    booking.status = "completed";
  }
  await booking.save();
  return Booking.findById(booking._id)
    .populate("clientId", "name email phone profileImage")
    .populate("artistId", "name address profileImage");
};

export const BookingServices = { createBooking, getMyBookings, getArtistBookings, getAllBookings, changeStatus };
