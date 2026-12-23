import type { z } from "zod";
import { prisma } from "../prisma.js";
import { AppError } from "../utils/AppError.js";
import type { updateUserSchema } from "../validations/admin.validation.js";

export const getUsers = () =>
  prisma.user.findMany({ select: { id: true, name: true, email: true, role: true, isBlocked: true } });

export async function updateUser(id: string, adminId: string, data: z.infer<typeof updateUserSchema>) {
  if (id === adminId) throw new AppError(400, "You cannot change yourself");
  const { count } = await prisma.user.updateMany({ where: { id }, data });
  if (!count) throw new AppError(404, "User not found");
}

export async function getStats() {
  const [users, turfs, bookings, paid] = await Promise.all([
    prisma.user.count(),
    prisma.turf.count(),
    prisma.booking.count(),
    prisma.booking.aggregate({
      where: { status: { in: ["PAID", "APPROVED", "COMPLETED"] } },
      _sum: { amount: true },
    }),
  ]);
  return { users, turfs, bookings, revenue: paid._sum.amount ?? 0 };
}