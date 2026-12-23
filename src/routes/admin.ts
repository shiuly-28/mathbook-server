import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";
import { sendResponse } from "../utils/sendResponse.js";

const router = Router();
router.use(verifyToken, verifyRole("ADMIN"));

router.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isBlocked: true },
  });
  sendResponse(res, 200, "Users", users);
});

router.patch("/users/:id", async (req, res) => {
  const data = z.object({
    role: z.enum(["PLAYER", "OWNER", "ADMIN"]).optional(),
    isBlocked: z.boolean().optional(),
  }).parse(req.body);

  const id = String(req.params.id);
  if (id === res.locals.user.id) return sendResponse(res, 400, "You cannot change yourself");

  const { count } = await prisma.user.updateMany({ where: { id }, data });
  if (!count) return sendResponse(res, 404, "User not found");
  sendResponse(res, 200, "User updated");
});

router.get("/stats", async (_req, res) => {
  const [users, turfs, bookings, paid] = await Promise.all([
    prisma.user.count(),
    prisma.turf.count(),
    prisma.booking.count(),
    prisma.booking.aggregate({
      where: { status: { in: ["PAID", "APPROVED", "COMPLETED"] } },
      _sum: { amount: true },
    }),
  ]);
  sendResponse(res, 200, "Stats", { users, turfs, bookings, revenue: paid._sum.amount ?? 0 });
});

export default router;