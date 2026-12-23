import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import turfRouter from "./routes/turfs.js";
import bookingRouter from "./routes/bookings.js";
import adminRouter from "./routes/admin.js";
import { errorHandler } from "./middleware/error.js";

export const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.send("MathBook server running");
});

app.use("/api/auth", authRouter);
app.use("/api/turfs", turfRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/admin", adminRouter);

app.use(errorHandler);
export default app;