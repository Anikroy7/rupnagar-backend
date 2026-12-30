import { z } from "zod";

const packageTypeSchema = z.enum(["basic", "premium", "ultimate"]);

const nameSchema = z.string().trim().max(40).optional();
const servicesSchema = z.array(z.string().trim().min(1).max(80)).max(15).optional();

const createPackageValidationSchema = z.object({
  body: z.object({
    type: packageTypeSchema,
    name: nameSchema,
    services: servicesSchema,
    duration: z.string({ required_error: "Duration is required" }),
    price: z.number({ required_error: "Price is required" }).min(0),
  }),
});

const updatePackageValidationSchema = z.object({
  body: z.object({
    type: packageTypeSchema.optional(),
    name: nameSchema,
    services: servicesSchema,
    duration: z.string().optional(),
    price: z.number().min(0).optional(),
  }),
});

export const PackageValidation = {
  createPackageValidationSchema,
  updatePackageValidationSchema,
};
