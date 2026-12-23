import { Router } from "express";
import * as adminController from "../controllers/admin.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();
router.use(verifyToken, verifyRole("ADMIN"));

router.get("/users", adminController.getUsers);
router.patch("/users/:id", adminController.updateUser);
router.get("/stats", adminController.getStats);

export default router;