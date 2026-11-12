import { z } from "zod";

const createPersonalExpenseValidationSchema = z.object({
  body: z.object({
    purpose: z.string({ required_error: "Purpose is required" }).trim().min(1),
    price: z.number({ required_error: "Price is required" }).min(0),
  }),
});

export const PersonalExpenseValidation = {
  createPersonalExpenseValidationSchema,
};