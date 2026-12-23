import type { Request, Response } from "express";
import * as bookingService from "../services/booking.service.js";
import { sendResponse } from "../utils/sendResponse.js";
import { bookingSchema, statusSchema } from "../validations/booking.validation.js";

export async function create(req: Request, res: Response) {
  const data = await bookingService.create(bookingSchema.parse(req.body), res.locals.user);
  sendResponse(res, 201, "Go to payment", data);
}

export async function paymentSuccess(req: Request, res: Response) {
  const valid = await bookingService.confirmPayment(String(req.body.val_id));
  res.redirect(`${process.env.CLIENT_URL}/payment/${valid ? "success" : "fail"}`);
}

export async function paymentFail(req: Request, res: Response) {
  await bookingService.cancelPayment(String(req.body.tran_id));
  res.redirect(`${process.env.CLIENT_URL}/payment/fail`);
}

export async function getAll(_req: Request, res: Response) {
  sendResponse(res, 200, "Bookings", await bookingService.getAll(res.locals.user));
}

export async function changeStatus(req: Request, res: Response) {
  const { status } = statusSchema.parse(req.body);
  await bookingService.changeStatus(String(req.params.id), res.locals.user.id, status);
  sendResponse(res, 200, "Status updated");
}