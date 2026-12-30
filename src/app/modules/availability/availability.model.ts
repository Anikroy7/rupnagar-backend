import { Schema, model, Types } from "mongoose";
import { TSlotKey } from "../booking/booking.model";

export type TSlotTime = { start: string; end: string };

export type TAvailability = {
  artistId: Types.ObjectId | string;
  slots: Record<TSlotKey, TSlotTime>;
  weeklyOff: number[];
  /** Slots the artist never works in. Closed on every date. */
  offSlots: TSlotKey[];
  dateOverrides: { date: string; closedAll: boolean; closedSlots: TSlotKey[] }[];
};

export const DEFAULT_SLOTS: Record<TSlotKey, TSlotTime> = {
  morning: { start: "07:00", end: "11:00" },
  noon: { start: "12:00", end: "16:00" },
  evening: { start: "17:00", end: "21:00" },
};

const slotTime = { start: { type: String, required: true }, end: { type: String, required: true } };

const schema = new Schema<TAvailability>(
  {
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    slots: {
      morning: { type: slotTime, default: () => ({ ...DEFAULT_SLOTS.morning }), _id: false },
      noon: { type: slotTime, default: () => ({ ...DEFAULT_SLOTS.noon }), _id: false },
      evening: { type: slotTime, default: () => ({ ...DEFAULT_SLOTS.evening }), _id: false },
    },
    weeklyOff: { type: [Number], default: [] },
    offSlots: { type: [String], default: [] },
    dateOverrides: {
      type: [
        {
          _id: false,
          date: { type: String, required: true },
          closedAll: { type: Boolean, default: false },
          closedSlots: { type: [String], default: [] },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);

export const Availability = model<TAvailability>("Availability", schema);
