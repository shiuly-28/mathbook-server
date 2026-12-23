import bcrypt from "bcrypt";
import type { z } from "zod";
import { prisma } from "../prisma.js";
import { AppError } from "../utils/AppError.js";
import type { loginSchema, registerSchema } from "../validations/auth.validation.js";

export async function register({ name, email, password, role }: z.infer<typeof registerSchema>) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new AppError(409, "Email already used");

  const user = await prisma.user.create({
    data: { name, email, role, password: await bcrypt.hash(password, 10) },
  });
  return { id: user.id, name, email, role };
}

export async function login({ email, password }: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Wrong email or password");
  }
  if (user.isBlocked) throw new AppError(403, "You are blocked");
  return { id: user.id, name: user.name, email, role: user.role };
}