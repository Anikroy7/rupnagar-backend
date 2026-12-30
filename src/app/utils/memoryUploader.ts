import multer from "multer";
import AppError from "../errors/AppError";

const ALLOWED = ["image/png", "image/jpg", "image/jpeg", "image/webp"];

export const memoryUploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, done) => {
    if (ALLOWED.includes(file.mimetype)) done(null, true);
    else done(new AppError(400, "Only JPG, PNG or WEBP images are allowed"));
  },
});
