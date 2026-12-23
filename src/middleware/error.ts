import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";
import { sendResponse } from "../utils/sendResponse.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return sendResponse(res, 400, "Invalid input", err.issues);
  if (err instanceof AppError) return sendResponse(res, err.status, err.message);
  console.error(err);
  sendResponse(res, 500, "Something went wrong");
};