import { z } from "zod";

export const albumSchema = z.object({
  title: z.string().trim().min(1, "Give the album a name.").max(80, "Keep the name under 80 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Keep the description under 500 characters.")
    .transform((v) => v || null),
  eventDate: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date.")
    .transform((v) => v || null),
  visibility: z.enum(["private", "friends"]).default("private"),
});

export const uploadItemSchema = z.object({
  clientId: z.string().min(1).max(64),
  hash: z.string().regex(/^[0-9a-f]{64}$/),
  width: z.number().int().min(1).max(4096),
  height: z.number().int().min(1).max(4096),
  thumbType: z.enum(["image/webp", "image/jpeg"]),
});

export type UploadItem = z.infer<typeof uploadItemSchema>;
export const MAX_FILES_PER_BATCH = 50;
