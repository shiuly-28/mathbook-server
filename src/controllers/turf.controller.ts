import type { Request, Response } from "express";
import * as turfService from "../services/turf.service.js";
import { turfSchema, turfQuerySchema } from "../validations/turf.validation.js";

export async function getAll(req: Request, res: Response) {
  res.json(await turfService.getAll(turfQuerySchema.parse(req.query)));
}

export async function getMine(_req: Request, res: Response) {
  res.json(await turfService.getMine(res.locals.user.id));
}

export async function getOne(req: Request, res: Response) {
  res.json(await turfService.getOne(String(req.params.id)));
}

export async function create(req: Request, res: Response) {
  const data = turfSchema.parse(req.body);
  res.status(201).json(await turfService.create(data, res.locals.user.id));
}

export async function update(req: Request, res: Response) {
  const data = turfSchema.partial().parse(req.body);
  await turfService.update(String(req.params.id), res.locals.user.id, data);
  res.json({ message: "Updated" });
}

export async function remove(req: Request, res: Response) {
  await turfService.remove(String(req.params.id), res.locals.user.id);
  res.json({ message: "Deleted" });
}