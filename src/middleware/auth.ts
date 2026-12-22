import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma.js";

export async function verifyToken(req: Request, res: Response, next: NextFunction) {
  let userId: string;
  try {
    const payload = jwt.verify(req.cookies.token, process.env.JWT_SECRET!) as { id: string };
    userId = payload.id;
  } catch {
    return res.status(401).json({ message: "Please login" });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.isBlocked) {
    return res.status(403).json({ message: "Access denied" });
  }

  res.locals.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
}

export const verifyRole = (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(res.locals.user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };