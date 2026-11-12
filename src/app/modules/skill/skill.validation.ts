import { z } from "zod";

const createSkillValidationSchema = z.object({
  body: z.object({
    name: z.string({ required_error: "Skill name is required" }),
    artistId: z.string({ required_error: "Artist id is required" }),
  }),
});

export const SkillValidation = {
  createSkillValidationSchema,
};
