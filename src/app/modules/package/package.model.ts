import { Schema, model } from "mongoose";
import { PackageModel, TPackage } from "./package.interface";

const packageSchema = new Schema<TPackage, PackageModel>(
  {
    type: {
      type: String,
      enum: ["basic", "premium", "ultimate"],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
    services: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },
    duration: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    artistId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

packageSchema.index({ artistId: 1, type: 1 }, { unique: true });

export const Package = model<TPackage, PackageModel>("Package", packageSchema);
