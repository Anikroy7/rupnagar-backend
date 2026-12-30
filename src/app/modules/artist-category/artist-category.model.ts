import { Schema, model, Types } from "mongoose";

export type TArtistCategory = { name: string; artistId: Types.ObjectId | string };

const schema = new Schema<TArtistCategory>(
  {
    name: { type: String, required: true, trim: true },
    artistId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

schema.index({ artistId: 1, name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export const ArtistCategory = model<TArtistCategory>("ArtistCategory", schema);
