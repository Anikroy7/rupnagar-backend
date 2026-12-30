import { Schema, model, Types } from "mongoose";

export const WORK_PLACES = ["client_home", "studio"] as const;
export const EXPERIENCE_LEVELS = ["", "Less than 1 year", "1–3 years", "3–5 years", "5+ years"] as const;

export type TArtistProfile = {
  artistId: Types.ObjectId | string;
  bio?: string;
  headline?: string;
  experience?: string;
  worksAt: string[];
  travelFee?: number;
  brands: string[];
  acceptingBookings: boolean;
  portfolio: { url: string; publicId: string }[];
};

const schema = new Schema<TArtistProfile>(
  {
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    bio: { type: String, trim: true, maxlength: 600, default: "" },
    headline: { type: String, trim: true, maxlength: 60, default: "" },
    experience: { type: String, enum: EXPERIENCE_LEVELS, default: "" },
    worksAt: { type: [{ type: String, enum: WORK_PLACES }], default: [] },
    travelFee: { type: Number, min: 0, max: 100000, default: 0 },
    brands: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
    acceptingBookings: { type: Boolean, default: true },
    portfolio: {
      type: [{ _id: false, url: { type: String, required: true }, publicId: { type: String, required: true } }],
      default: [],
    },
  },
  { timestamps: true },
);

export const ArtistProfile = model<TArtistProfile>("ArtistProfile", schema);
