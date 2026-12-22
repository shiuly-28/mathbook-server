import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
const onlyOwner = verifyRole("OWNER");

const turfSchema = z.object({
  name: z.string().trim().min(2),
  location: z.string().trim().min(2),
  pricePerHour: z.coerce.number().int().positive(),
});

const querySchema = z.object({
  search: z.string().default(""),
  location: z.string().optional(),
  sort: z.enum(["asc", "desc"]).default("asc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});

router.get("/", async (req, res) => {
  const { search, location, sort, page, limit } = querySchema.parse(req.query);
  const where = {
    name: { contains: search, mode: "insensitive" as const },
    ...(location && { location }),
  };
  const [turfs, total] = await Promise.all([
    prisma.turf.findMany({
      where,
      orderBy: { pricePerHour: sort },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.turf.count({ where }),
  ]);
  res.json({ turfs, total, page, totalPages: Math.ceil(total / limit) });
});

router.get("/mine", verifyToken, onlyOwner, async (_req, res) => {
  res.json(await prisma.turf.findMany({ where: { ownerId: res.locals.user.id } }));
});

router.get("/:id", async (req, res) => {
  const turf = await prisma.turf.findUnique({ where: { id: String(req.params.id) } });
  if (!turf) return res.status(404).json({ message: "Turf not found" });
  res.json(turf);
});

router.post("/", verifyToken, onlyOwner, async (req, res) => {
  const data = turfSchema.parse(req.body);
  const turf = await prisma.turf.create({
    data: { ...data, ownerId: res.locals.user.id },
  });
  res.status(201).json(turf);
});

router.patch("/:id", verifyToken, onlyOwner, async (req, res) => {
  const data = turfSchema.partial().parse(req.body);
  const where = { id: String(req.params.id), ownerId: res.locals.user.id };
  const { count } = await prisma.turf.updateMany({ where, data });
  if (!count) return res.status(404).json({ message: "Turf not found" });
  res.json({ message: "Updated" });
});

router.delete("/:id", verifyToken, onlyOwner, async (req, res) => {
  const where = { id: String(req.params.id), ownerId: res.locals.user.id };
  const booked = await prisma.booking.count({ where: { turf: where } });
  if (booked) return res.status(409).json({ message: "Turf has bookings" });
  const { count } = await prisma.turf.deleteMany({ where });
  if (!count) return res.status(404).json({ message: "Turf not found" });
  res.json({ message: "Deleted" });
});

export default router;