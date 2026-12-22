import { Router, type Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { verifyToken } from "../middleware/auth.js";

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
  const token = jwt.sign({ id }, process.env.JWT_SECRET!, { expiresIn: "7d" });
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post("/register", async (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Invalid input" });

  const { name, email, password, role } = result.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return res.status(409).json({ message: "Email already used" });

  const user = await prisma.user.create({
    data: { name, email, role, password: await bcrypt.hash(password, 10) },
  });

  setToken(res, user.id);
  res.status(201).json({ id: user.id, name, email, role });
});

router.post("/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Invalid input" });

  const { email, password } = result.data;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Wrong email or password" });
  }
  if (user.isBlocked) return res.status(403).json({ message: "You are blocked" });

  setToken(res, user.id);
  res.json({ id: user.id, name: user.name, email, role: user.role });
});



export default router;