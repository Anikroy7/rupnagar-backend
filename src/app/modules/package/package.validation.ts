import { z } from "zod";

const packageTypeSchema = z.enum(["basic", "premium", "ultimate"]);

const createPackageValidationSchema = z.object({
  body: z.object({
    type: packageTypeSchema,
    duration: z.string({ required_error: "Duration is required" }),
    price: z.number({ required_error: "Price is required" }).min(0),
    artistId: z.string({ required_error: "Artist id is required" }),
  }),
});

const updatePackageValidationSchema = z.object({
  body: z.object({
    type: packageTypeSchema.optional(),
    duration: z.string().optional(),
    price: z.number().min(0).optional(),
    artistId: z.string().optional(),
  }),
});

export const PackageValidation = {
  createPackageValidationSchema,
  updatePackageValidationSchema,
};
