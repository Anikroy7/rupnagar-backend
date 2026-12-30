import { z } from "zod";

export const createUserValidationSchema = z.object({
  body: z.object({
    password: z.string().min(6, "Password must be at least 6 characters").max(20),
    name: z.string().trim().min(2),
    profileImage: z.string().optional(),
    email: z.string().email(),
    phone: z.string().trim().min(6),
    address: z.string().trim().min(2).optional(),
    // admins can never self-register
    role: z.enum(["client", "artist"]),
  }).refine((b) => b.role === "artist" || !!b.address, {
    // artists add their area later, in the profile setup
    message: "Address is required",
    path: ["address"],
  }),
});

export const updateUserValidationSchema = z.object({
  body: z.object({
    password: z.string().min(6).max(20).optional(),
    name: z.string().trim().min(2).optional(),
    profileImage: z.string().optional(),
    phone: z.string().trim().min(6).optional(),
    address: z.string().trim().min(2).optional(),
  }),
});

export const updateUserFollwersValidationSchema = z.object({
  body: z.object({
    userId: z.string(),
    followingId: z.string(),
  }),
});

export const UserValidation = {
  createUserValidationSchema,
  updateUserValidationSchema,
};
