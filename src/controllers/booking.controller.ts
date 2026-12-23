import type { Request, Response } from "express";
import * as bookingService from "../services/booking.service.js";
import { sendResponse } from "../utils/sendResponse.js";
import { bookingSchema, statusSchema } from "../validations/booking.validation.js";

const clientUrl = () => process.env.CLIENT_URL || "http://localhost:3000";

export async function create(req: Request, res: Response) {
  const data = await bookingService.create(bookingSchema.parse(req.body), res.locals.user);
  sendResponse(res, 201, "Go to payment", data);
}

export async function paymentSuccess(req: Request, res: Response) {
  const valid = await bookingService.confirmPayment(String(req.body.val_id));
  const url = `${clientUrl()}/payment/${valid ? "success" : "fail"}`;
  console.log("REDIRECT:", url);
  res.redirect(url);
}

export async function paymentFail(req: Request, res: Response) {
  await bookingService.cancelPayment(String(req.body.tran_id));
  res.redirect(`${clientUrl()}/payment/fail`);
}

export async function getAll(_req: Request, res: Response) {
  sendResponse(res, 200, "Bookings", await bookingService.getAll(res.locals.user));
}

export async function changeStatus(req: Request, res: Response) {
  const { status } = statusSchema.parse(req.body);
  await bookingService.changeStatus(String(req.params.id), res.locals.user.id, status);
  sendResponse(res, 200, "Status updated");
}

export async function cancelOwn(req: Request, res: Response) {
  await bookingService.cancelOwn(String(req.params.id), res.locals.user.id);
  sendResponse(res, 200, "Booking cancelled");
}

export async function removeOwn(req: Request, res: Response) {
  await bookingService.removeOwn(String(req.params.id), res.locals.user.id);
  sendResponse(res, 200, "Booking deleted");
}