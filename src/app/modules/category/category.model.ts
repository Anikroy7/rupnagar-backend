import { Schema, model } from "mongoose";

export type TCategory = { name: string; isActive: boolean };

const categorySchema = new Schema<TCategory>(
  {
    name: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// case-insensitive uniqueness
categorySchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export const Category = model<TCategory>("Category", categorySchema);

export const DEFAULT_CATEGORIES = [
  "Bridal Makeup",
  "Party Makeup",
  "HD Makeup",
  "Hair Styling",
  "Mehendi",
  "Nail Art",
  "Skin Care & Facial",
  "Saree Draping",
  "Photoshoot Makeup",
  "Holud & Engagement",
];
