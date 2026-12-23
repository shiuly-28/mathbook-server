import bcrypt from "bcrypt";
import type { z } from "zod";
import { prisma } from "../prisma.js";
import { AppError } from "../utils/AppError.js";
import type { loginSchema, registerSchema } from "../validations/auth.validation.js";
import { OAuth2Client } from "google-auth-library";

const google = new OAuth2Client();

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

export async function googleLogin(credential: string) {
  const ticket = await google
    .verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID! })
    .catch(() => { throw new AppError(401, "Google login failed"); });

  const payload = ticket.getPayload();
  if (!payload?.email || !payload.email_verified) throw new AppError(401, "Google login failed");

  const email = payload.email.toLowerCase();
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: payload.name ?? email },
  });
  if (user.isBlocked) throw new AppError(403, "You are blocked");
  return { id: user.id, name: user.name, email, role: user.role };
}