import { z } from "zod";

export const updateUserSchema = z.object({
  role: z.enum(["PLAYER", "OWNER", "ADMIN"]).optional(),
  isBlocked: z.boolean().optional(),
});