import { Router } from "express";
import * as bookingController from "../controllers/booking.controller.js";
import { verifyToken, verifyRole } from "../middleware/auth.js";

const router = Router();

router.post("/", verifyToken, verifyRole("PLAYER"), bookingController.create);
router.post("/payment/success", bookingController.paymentSuccess);
router.post(["/payment/fail", "/payment/cancel"], bookingController.paymentFail);
router.get("/", verifyToken, bookingController.getAll);
router.patch("/:id/status", verifyToken, verifyRole("OWNER"), bookingController.changeStatus);
router.patch("/:id/cancel", verifyToken, verifyRole("PLAYER"), bookingController.cancelOwn);
router.delete("/:id", verifyToken, verifyRole("PLAYER"), bookingController.removeOwn);

export default router;