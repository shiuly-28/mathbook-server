import type { Request, Response, NextFunction } from "express";
import { prisma } from "../prisma.js";
import { readToken } from "../utils/jwt.js";
import { sendResponse } from "../utils/sendResponse.js";

export async function verifyToken(req: Request, res: Response, next: NextFunction) {
  let userId: string;
  try {
    userId = readToken(req.cookies.token).id;
  } catch {
    return sendResponse(res, 401, "Please login");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.isBlocked) return sendResponse(res, 403, "Access denied");

  res.locals.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  next();
}

export const verifyRole = (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(res.locals.user.role)) return sendResponse(res, 403, "Forbidden");
    next();
  };