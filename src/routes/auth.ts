import { Router, type Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { verifyToken } from "../middleware/auth.js";
import { createToken } from "../utils/jwt.js";
import { sendResponse } from "../utils/sendResponse.js";

const router = Router();

const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(6).max(72),
});

const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2),
  role: z.enum(["PLAYER", "OWNER"]).default("PLAYER"),
});

function setToken(res: Response, id: string) {
  res.cookie("token", createToken(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post("/register", async (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) return sendResponse(res, 400, "Invalid input");

  const { name, email, password, role } = result.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return sendResponse(res, 409, "Email already used");

  const user = await prisma.user.create({
    data: { name, email, role, password: await bcrypt.hash(password, 10) },
  });

  setToken(res, user.id);
  sendResponse(res, 201, "Registered", { id: user.id, name, email, role });
});

router.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) return sendResponse(res, 400, "Invalid input");

  const { email, password } = result.data;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return sendResponse(res, 401, "Wrong email or password");
  }
  if (user.isBlocked) return sendResponse(res, 403, "You are blocked");

  setToken(res, user.id);
  sendResponse(res, 200, "Logged in", { id: user.id, name: user.name, email, role: user.role });
});

router.get("/me", verifyToken, (_req, res) => {
  sendResponse(res, 200, "Profile", res.locals.user);
});

router.post("/logout", (_req, res) => {
  res.clearCookie("token");
  sendResponse(res, 200, "Logged out");
});

export default router;