import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import vocabRoutes from "./routes/vocabRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { getAiCapabilities } from "./services/aiService.js";

const app = express();

// Trust Render / reverse proxy for secure cookies
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (
        allowedOrigins.includes(cleanOrigin) ||
        /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/i.test(cleanOrigin) ||
        (process.env.NODE_ENV !== "production" && /^http:\/\/localhost:\d+$/.test(cleanOrigin))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS ruxsat bermadi: ${origin}`));
    },
    credentials: true
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.json({
    name: "LexiMind AI Backend",
    status: "running",
    health: "/api/health"
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    dbConnected: mongoose.connection.readyState === 1,
    ai: getAiCapabilities()
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/vocab", vocabRoutes);
app.use("/api/chat", chatRoutes);

const port = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(port, () => console.log(`Backend: http://localhost:${port}`));
  })
  .catch((error) => {
    console.error("MongoDB ulanmadi:", error.message);
    process.exit(1);
  });
