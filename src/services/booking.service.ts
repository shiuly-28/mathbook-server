import { randomUUID } from "node:crypto";
import { Prisma, Status } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../prisma.js";
import { AppError } from "../utils/AppError.js";
import { initPayment, validatePayment } from "../utils/sslcommerz.js";
import type { bookingSchema } from "../validations/booking.validation.js";

type User = { id: string; name: string; email: string; role: string };

export async function create({ turfId, date, startHour }: z.infer<typeof bookingSchema>, user: User) {
  const start = new Date(`${date}T${String(startHour).padStart(2, "0")}:00:00+06:00`);
  if (start <= new Date()) throw new AppError(400, "Choose a future time");

  const turf = await prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) throw new AppError(404, "Turf not found");

  // ৩০ মিনিটে payment না হলে slot ছেড়ে দাও
  await prisma.booking.updateMany({
    where: { status: "PENDING", createdAt: { lt: new Date(Date.now() - 30 * 60 * 1000) } },
    data: { status: "CANCELLED" },
  });

  const transactionId = randomUUID().replaceAll("-", "").slice(0, 30);
  try {
    await prisma.booking.create({
      data: { turfId, date: new Date(date), startHour, amount: turf.pricePerHour, userId: user.id, transactionId },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(409, "Slot already booked");
    }
    throw error;
  }

  const callback = `${process.env.SERVER_URL}/api/bookings/payment`;
  const payment = await initPayment({
    total_amount: String(turf.pricePerHour),
    currency: "BDT",
    tran_id: transactionId,
    success_url: `${callback}/success`,
    fail_url: `${callback}/fail`,
    cancel_url: `${callback}/cancel`,
    ipn_url: `${callback}/success`,
    cus_name: user.name,
    cus_email: user.email,
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: "01700000000",
    shipping_method: "NO",
    product_name: turf.name,
    product_category: "Turf",
    product_profile: "non-physical-goods",
  });

  if (!payment.GatewayPageURL) {
    await prisma.booking.update({ where: { transactionId }, data: { status: "CANCELLED" } });
    throw new AppError(502, "Payment could not start");
  }
  return { url: payment.GatewayPageURL };
}

export async function confirmPayment(valId: string) {
  const data = await validatePayment(valId);
  const booking = await prisma.booking.findUnique({ where: { transactionId: String(data.tran_id) } });

  if (!booking || !["VALID", "VALIDATED"].includes(data.status) || Number(data.amount) !== booking.amount) {
    return false;
  }
  await prisma.booking.updateMany({ where: { id: booking.id, status: "PENDING" }, data: { status: "PAID" } });
  return true;
}

export const cancelPayment = (transactionId: string) =>
  prisma.booking.updateMany({ where: { transactionId, status: "PENDING" }, data: { status: "CANCELLED" } });

export function getAll({ id, role }: User) {
  const where = role === "ADMIN" ? {} : role === "OWNER" ? { turf: { ownerId: id } } : { userId: id };
  return prisma.booking.findMany({
    where,
    include: { turf: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function changeStatus(id: string, ownerId: string, status: Status) {
  const from: Status = status === "COMPLETED" ? "APPROVED" : "PAID";
  const { count } = await prisma.booking.updateMany({
    where: { id, status: from, turf: { ownerId } },
    data: { status },
  });
  if (!count) throw new AppError(400, "Status change not allowed");
}

export async function cancelOwn(id: string, userId: string) {
  const { count } = await prisma.booking.updateMany({
    where: { id, userId, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  if (!count) throw new AppError(400, "Only your pending booking can be cancelled");
}

export async function removeOwn(id: string, userId: string) {
  const { count } = await prisma.booking.deleteMany({ where: { id, userId, status: "PENDING" } });
  if (!count) throw new AppError(400, "Only your pending booking can be deleted");
}