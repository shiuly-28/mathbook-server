import "dotenv/config";
import { app } from "./app.js";

const port = process.env.PORT || 5000;

console.log("CLIENT_URL =", process.env.CLIENT_URL);
console.log("SERVER_URL =", process.env.SERVER_URL);

app.listen(port, () => console.log(`Server running on port ${port}`));