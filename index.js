import express from "express";
import dotenv from "dotenv"
import databaseConfig from "./src/config/db.config.js";

dotenv.config();

databaseConfig();

const app = express();
const PORT = process.env.PORT;

app.listen(PORT, () => console.log(`Backend running on PORT:${PORT}`));

