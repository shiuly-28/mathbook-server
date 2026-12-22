import type { Response } from "express";

export const sendResponse = (res: Response, status: number, message: string, data?: unknown) =>
  res.status(status).json({ success: status < 400, message, data });