import { Schema, model, Types } from "mongoose";

export type TSlotKey = "morning" | "noon" | "evening";
export const SLOT_KEYS: TSlotKey[] = ["morning", "noon", "evening"];

export type TBooking = {
  code: string;
  clientId: Types.ObjectId | string;
  artistId: Types.ObjectId | string;
  package: { packageId: Types.ObjectId | string; type: string; name?: string; price: number; duration: string };
  date: string; // YYYY-MM-DD (Asia/Dhaka)
  slot: TSlotKey;
  slotStart: string;
  slotEnd: string;
  total: number;
  advancePaid: number;
  remaining: number;
  paymentStatus: "paid";
  status: "pending" | "confirmed" | "cancelled" | "completed";
  venue: string; // where the artist should come
  cancelledBy?: "client" | "artist";
  active: boolean; // false once cancelled; frees the slot (partial indexes cannot use $ne)
};

const bookingSchema = new Schema<TBooking>(
  {
    code: { type: String, required: true, unique: true },
    clientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    package: {
      packageId: { type: Schema.Types.ObjectId, ref: "Package", required: true },
      type: { type: String, required: true },
      name: { type: String, default: "" },
      price: { type: Number, required: true },
      duration: { type: String, required: true },
    },
    date: { type: String, required: true },
    slot: { type: String, enum: SLOT_KEYS, required: true },
    slotStart: { type: String, required: true },
    slotEnd: { type: String, required: true },
    total: { type: Number, required: true },
    advancePaid: { type: Number, required: true },
    remaining: { type: Number, required: true },
    paymentStatus: { type: String, enum: ["paid"], default: "paid" },
    status: { type: String, enum: ["pending", "confirmed", "cancelled", "completed"], default: "pending" },
    venue: { type: String, trim: true, default: "" },
    cancelledBy: { type: String, enum: ["client", "artist"] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// The real double-booking guard: one active booking per artist/date/slot.
bookingSchema.index(
  { artistId: 1, date: 1, slot: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);

export const Booking = model<TBooking>("Booking", bookingSchema);
