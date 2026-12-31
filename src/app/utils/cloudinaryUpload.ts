import { v2 as cloudinary } from "cloudinary";
import config from "../config";

cloudinary.config({
  cloud_name: config.cloud_name,
  api_key: config.api_key,
  api_secret: config.api_secret,
  secure: true,
});

export type TUploaded = { url: string; publicId: string };

export const uploadBufferToCloudinary = (
  buffer: Buffer,
  folder: string,
  /** Reuse an id to replace the picture that is stored under it. */
  publicId?: string,
): Promise<TUploaded> =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image", ...(publicId ? { public_id: publicId, overwrite: true } : {}) },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error("Upload failed"));
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(buffer);
  });

export const destroyCloudinaryImage = (publicId: string) =>
  cloudinary.uploader.destroy(publicId);
