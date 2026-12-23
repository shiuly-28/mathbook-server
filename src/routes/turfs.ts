import { Router } from "express";
import * as turfController from "../controllers/turf.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
const onlyOwner = verifyRole("OWNER");

router.get("/", turfController.getAll);
router.get("/mine", verifyToken, onlyOwner, turfController.getMine);
router.get("/:id", turfController.getOne);
router.post("/", verifyToken, onlyOwner, turfController.create);
router.patch("/:id", verifyToken, onlyOwner, turfController.update);
router.delete("/:id", verifyToken, onlyOwner, turfController.remove);

export default router;