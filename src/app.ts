import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import authRouter from "./routes/auth.js";
import turfRouter from "./routes/turfs.js";
import bookingRouter from "./routes/bookings.js";
import adminRouter from "./routes/admin.js"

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

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: "Invalid input", errors: err.issues });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
};
app.use(errorHandler);
export default app;