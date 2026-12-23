import { z } from "zod";

export const turfSchema = z.object({
  name: z.string().trim().min(2),
  location: z.string().trim().min(2),
  pricePerHour: z.coerce.number().int().positive(),
});

export const turfQuerySchema = z.object({
  search: z.string().default(""),
  location: z.string().optional(),
  sort: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});