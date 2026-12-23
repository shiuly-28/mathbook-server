import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import { createToken } from "../utils/jwt.js";
import { sendResponse } from "../utils/sendResponse.js";
import { loginSchema, registerSchema } from "../validations/auth.validation.js";

function setToken(res: Response, id: string) {
  res.cookie("token", createToken(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req: Request, res: Response) {
  const user = await authService.register(registerSchema.parse(req.body));
  setToken(res, user.id);
  sendResponse(res, 201, "Registered", user);
}

export async function login(req: Request, res: Response) {
  const user = await authService.login(loginSchema.parse(req.body));
  setToken(res, user.id);
  sendResponse(res, 200, "Logged in", user);
}

export function me(_req: Request, res: Response) {
  sendResponse(res, 200, "Profile", res.locals.user);
}

export function logout(_req: Request, res: Response) {
  res.clearCookie("token");
  sendResponse(res, 200, "Logged out");
}

export async function google(req: Request, res: Response) {
  const user = await authService.googleLogin(String(req.body.credential));
  setToken(res, user.id);
  sendResponse(res, 200, "Logged in", user);
}