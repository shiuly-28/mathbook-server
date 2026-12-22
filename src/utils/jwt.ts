import jwt from "jsonwebtoken";

export const createToken = (id: string) =>
  jwt.sign({ id }, process.env.JWT_SECRET!, { expiresIn: "7d" });

export const readToken = (token: string) =>
  jwt.verify(token, process.env.JWT_SECRET!) as { id: string };