import type { Request, Response } from "express";
import * as adminService from "../services/admin.service.js";
import { sendResponse } from "../utils/sendResponse.js";
import { updateUserSchema } from "../validations/admin.validation.js";

export async function getUsers(_req: Request, res: Response) {
  sendResponse(res, 200, "Users", await adminService.getUsers());
}

export async function updateUser(req: Request, res: Response) {
  const data = updateUserSchema.parse(req.body);
  await adminService.updateUser(String(req.params.id), res.locals.user.id, data);
  sendResponse(res, 200, "User updated");
}

export async function getStats(_req: Request, res: Response) {
  sendResponse(res, 200, "Stats", await adminService.getStats());
}