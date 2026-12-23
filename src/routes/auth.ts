import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.get("/me", verifyToken, authController.me);
router.post("/logout", authController.logout);
router.post("/google", authController.google);

export default router;