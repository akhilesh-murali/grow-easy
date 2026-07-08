import "dotenv/config";
import express from "express";
import cors from "cors";
import logger from "./middleware/logger.js";
import { errorHandler } from "./middleware/error.js";
import { runMigrations } from "./db/migrate.js";
import importRoutes from "./routes/imports.js";

function validateEnv() {
  const required = ["GEMINI_API_KEY", "DATABASE_URL"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }
}

async function main() {
  validateEnv();

  await runMigrations();

  const app = express();
  const port = parseInt(process.env.PORT || "4000", 10);

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    })
  );
  app.use(express.json({ limit: "50mb" }));

  app.use("/api/imports", importRoutes);

  app.use(errorHandler);

  app.listen(port, () => {
    logger.info({ port }, "Server started");
  });
}

main().catch((err) => {
  logger.fatal({ err }, "Failed to start server");
  process.exit(1);
});
