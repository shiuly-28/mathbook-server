import { z } from "zod";

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(6).max(72),
});

export const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2),
  role: z.enum(["PLAYER", "OWNER"]).default("PLAYER"),
});