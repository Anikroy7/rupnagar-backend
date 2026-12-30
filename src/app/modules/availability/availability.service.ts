import httpStatus from "http-status";
import AppError from "../../errors/AppError";
import { daysInMonth, isValidDateString, todayInDhaka, weekdayOf } from "../../utils/dhakaDate";
import { Booking, SLOT_KEYS, TSlotKey } from "../booking/booking.model";
import { Availability, DEFAULT_SLOTS, TAvailability } from "./availability.model";

export type TSlotState = "free" | "booked" | "closed";
export type TDayStatus = "free" | "full" | "closed" | "past";
export type TDayInfo = {
  date: string;
  status: TDayStatus;
  slots: Record<TSlotKey, { state: TSlotState; start: string; end: string }>;
};

const getOrCreate = async (artistId: string) => {
  let doc = await Availability.findOne({ artistId });
  if (!doc) doc = await Availability.create({ artistId });
  return doc;
};

const TIME_RX = /^([01]\d|2[0-3]):[0-5]\d$/;

const updateSettings = async (
  artistId: string,
  payload: { slots?: Partial<Record<TSlotKey, { start: string; end: string }>>; weeklyOff?: number[]; offSlots?: TSlotKey[] },
) => {
  const doc = await getOrCreate(artistId);
  if (payload.slots) {
    for (const key of SLOT_KEYS) {
      const s = payload.slots[key];
      if (!s) continue;
      if (!TIME_RX.test(s.start) || !TIME_RX.test(s.end) || s.start >= s.end) {
        throw new AppError(httpStatus.BAD_REQUEST, `Invalid time range for ${key}: end must be after start`);
      }
      doc.slots[key] = { start: s.start, end: s.end };
    }
    // keep slots from overlapping (morning < noon < evening)
    if (doc.slots.morning.end > doc.slots.noon.start || doc.slots.noon.end > doc.slots.evening.start) {
      throw new AppError(httpStatus.BAD_REQUEST, "Morning, afternoon and evening times must not overlap");
    }
    doc.markModified("slots");
  }
  if (payload.weeklyOff) doc.weeklyOff = [...new Set(payload.weeklyOff)].sort();
  if (payload.offSlots) doc.offSlots = [...new Set(payload.offSlots)];
  return doc.save();
};

const setDateOverride = async (
  artistId: string,
  date: string,
  payload: { closedAll: boolean; closedSlots: TSlotKey[] },
) => {
  if (!isValidDateString(date)) throw new AppError(httpStatus.BAD_REQUEST, "Invalid date");
  if (date < todayInDhaka()) throw new AppError(httpStatus.BAD_REQUEST, "Cannot change a past date");

  const booked = await Booking.find({ artistId, date, status: { $ne: "cancelled" } }).select("slot");
  const bookedSlots = booked.map((b) => b.slot);
  if (payload.closedAll && bookedSlots.length) {
    throw new AppError(httpStatus.CONFLICT, "This day already has bookings and cannot be closed");
  }
  const clash = payload.closedSlots.filter((s) => bookedSlots.includes(s));
  if (clash.length) {
    throw new AppError(httpStatus.CONFLICT, `Already booked, cannot close: ${clash.join(", ")}`);
  }

  const doc = await getOrCreate(artistId);
  doc.dateOverrides = doc.dateOverrides.filter((o) => o.date !== date);
  if (payload.closedAll || payload.closedSlots.length) {
    doc.dateOverrides.push({ date, closedAll: payload.closedAll, closedSlots: payload.closedSlots });
  }
  return doc.save();
};

// Pure computation shared by the public calendar and booking validation.
export const computeDay = (
  av: Pick<TAvailability, "slots" | "weeklyOff" | "offSlots" | "dateOverrides">,
  date: string,
  bookedSlots: Set<string>,
  today = todayInDhaka(),
): TDayInfo => {
  const slots = av.slots ?? DEFAULT_SLOTS;
  const override = av.dateOverrides.find((o) => o.date === date);
  const dayClosed = av.weeklyOff.includes(weekdayOf(date)) || !!override?.closedAll;
  const out = {} as TDayInfo["slots"];
  for (const key of SLOT_KEYS) {
    const closed = dayClosed || av.offSlots.includes(key) || !!override?.closedSlots.includes(key);
    out[key] = {
      state: bookedSlots.has(key) ? "booked" : closed ? "closed" : "free",
      start: slots[key].start,
      end: slots[key].end,
    };
  }
  const states = SLOT_KEYS.map((k) => out[k].state);
  let status: TDayStatus;
  if (date < today) status = "past";
  else if (states.some((s) => s === "free")) status = "free";
  else if (states.some((s) => s === "booked")) status = "full";
  else status = "closed";
  return { date, status, slots: out };
};

const getMonthForArtist = async (artistId: string, month: string) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new AppError(httpStatus.BAD_REQUEST, "month must be YYYY-MM");
  const av =
    (await Availability.findOne({ artistId })) ?? { slots: DEFAULT_SLOTS, weeklyOff: [] as number[], offSlots: [] as TSlotKey[], dateOverrides: [] };
  const days = daysInMonth(month);
  const bookings = await Booking.find({
    artistId,
    status: { $ne: "cancelled" },
    date: { $gte: days[0], $lte: days[days.length - 1] },
  }).select("date slot");
  const byDate = new Map<string, Set<string>>();
  bookings.forEach((b) => {
    if (!byDate.has(b.date)) byDate.set(b.date, new Set());
    byDate.get(b.date)!.add(b.slot);
  });
  const today = todayInDhaka();
  return {
    settings: { slots: av.slots, weeklyOff: av.weeklyOff, offSlots: av.offSlots },
    days: days.map((d) => computeDay(av, d, byDate.get(d) ?? new Set(), today)),
  };
};

export const AvailabilityServices = { getOrCreate, updateSettings, setDateOverride, getMonthForArtist };
