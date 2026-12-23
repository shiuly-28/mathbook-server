import { Router } from "express";
import { randomUUID } from "node:crypto";
import { Prisma, Status } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";
import { initPayment, validatePayment } from "../utils/sslcommerz.js";
import { sendResponse } from "../utils/sendResponse.js";

const router = Router();

const bookingSchema = z.object({
  turfId: z.string(),
  date: z.iso.date(),
  startHour: z.number().int().min(6).max(22),
});

router.post("/", verifyToken, verifyRole("PLAYER"), async (req, res) => {
  const { turfId, date, startHour } = bookingSchema.parse(req.body);
  const user = res.locals.user;

  const start = new Date(`${date}T${String(startHour).padStart(2, "0")}:00:00+06:00`);
  if (start <= new Date()) return sendResponse(res, 400, "Choose a future time");

  const turf = await prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf) return sendResponse(res, 404, "Turf not found");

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
      return sendResponse(res, 409, "Slot already booked");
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
    return sendResponse(res, 502, "Payment could not start");
  }
  sendResponse(res, 201, "Go to payment", { url: payment.GatewayPageURL });
});

router.post("/payment/success", async (req, res) => {
  console.log("CALLBACK:", req.body.status, req.body.tran_id);

  const data = await validatePayment(String(req.body.val_id));
  const booking = await prisma.booking.findUnique({ where: { transactionId: String(data.tran_id) } });

  const valid =
    booking &&
    ["VALID", "VALIDATED"].includes(data.status) &&
    Number(data.amount) === booking.amount;

  console.log("RESULT:", data.status, data.amount, booking?.status, valid);

  if (valid) {
    await prisma.booking.updateMany({
      where: { id: booking.id, status: "PENDING" },
      data: { status: "PAID" },
    });
  }
  res.redirect(`${process.env.CLIENT_URL}/payment/${valid ? "success" : "fail"}`);
});

router.post(["/payment/fail", "/payment/cancel"], async (req, res) => {
  await prisma.booking.updateMany({
    where: { transactionId: String(req.body.tran_id), status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  res.redirect(`${process.env.CLIENT_URL}/payment/fail`);
});

// role অনুযায়ী booking list (admin সব payment দেখবে)
router.get("/", verifyToken, async (_req, res) => {
  const { id, role } = res.locals.user;
  const where = role === "ADMIN" ? {} : role === "OWNER" ? { turf: { ownerId: id } } : { userId: id };
  const bookings = await prisma.booking.findMany({
    where,
    include: { turf: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
  sendResponse(res, 200, "Bookings", bookings);
});

router.patch("/:id/status", verifyToken, verifyRole("OWNER"), async (req, res) => {
  const { status } = z.object({ status: z.enum(["APPROVED", "COMPLETED", "CANCELLED"]) }).parse(req.body);
  const from: Status = status === "COMPLETED" ? "APPROVED" : "PAID";
  const { count } = await prisma.booking.updateMany({
    where: { id: String(req.params.id), status: from, turf: { ownerId: res.locals.user.id } },
    data: { status },
  });
  if (!count) return sendResponse(res, 400, "Status change not allowed");
  sendResponse(res, 200, "Status updated");
});

export default router;