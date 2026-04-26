import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import endpoints from "./endpoints.js";
import { sql } from "./db/client.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, ".env") });

const app = express();
const normalizeOrigin = (value) => value.replace(/\/$/, "");

const allowedOrigins = (process.env.FRONTEND_URLS || process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:8080,http://localhost:8081")
  .split(",")
  .map((origin) => origin.trim())
  .map(normalizeOrigin)
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      const incomingOrigin = origin ? normalizeOrigin(origin) : origin;
      if (!incomingOrigin || allowedOrigins.includes(incomingOrigin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json());

app.use("/api", endpoints);

app.get("/health", (_, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

const PORT = Number(process.env.PORT) || 3001;

async function start() {
  // Keep schema backward-compatible when new fields are introduced.
  await sql`ALTER TABLE forms ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Uncategorized'`;

  app.listen(PORT, () => {
    console.log(`NxtForm API → http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
