import type { z } from "zod";
import { prisma } from "../prisma.js";
import { AppError } from "../utils/AppError.js";
import type { turfSchema, turfQuerySchema } from "../validations/turf.validation.js";

type TurfInput = z.infer<typeof turfSchema>;

export async function getAll({ search, location, sort, page, limit }: z.infer<typeof turfQuerySchema>) {
  const where = {
    name: { contains: search, mode: "insensitive" as const },
    ...(location && { location }),
  };
  const [turfs, total] = await Promise.all([
    prisma.turf.findMany({ where, orderBy: { pricePerHour: sort }, skip: (page - 1) * limit, take: limit }),
    prisma.turf.count({ where }),
  ]);
  return { turfs, total, page, totalPages: Math.ceil(total / limit) };
}

export const getMine = (ownerId: string) => prisma.turf.findMany({ where: { ownerId } });

export async function getOne(id: string) {
  const turf = await prisma.turf.findUnique({ where: { id } });
  if (!turf) throw new AppError(404, "Turf not found");
  return turf;
}

export const create = (data: TurfInput, ownerId: string) =>
  prisma.turf.create({ data: { ...data, ownerId } });

export async function update(id: string, ownerId: string, data: Partial<TurfInput>) {
  const { count } = await prisma.turf.updateMany({ where: { id, ownerId }, data });
  if (!count) throw new AppError(404, "Turf not found");
}

export async function remove(id: string, ownerId: string) {
  const where = { id, ownerId };
  const booked = await prisma.booking.count({ where: { turf: where } });
  if (booked) throw new AppError(409, "Turf has bookings");
  const { count } = await prisma.turf.deleteMany({ where });
  if (!count) throw new AppError(404, "Turf not found");
}