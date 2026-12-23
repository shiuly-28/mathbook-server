import { z } from "zod";

export const bookingSchema = z.object({
  turfId: z.string(),
  date: z.iso.date(),
  startHour: z.number().int().min(6).max(22),
});

export const statusSchema = z.object({
  status: z.enum(["APPROVED", "COMPLETED", "CANCELLED"]),
});