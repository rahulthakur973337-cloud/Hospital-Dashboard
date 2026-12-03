import "dotenv/config";
import express from "express";
import cors from "cors";
import os from "node:os";
import fileUpload from "express-fileupload";
import { clerkMiddleware } from "@clerk/express";
import { allowedOrigins, clerkConfigured } from "./lib/config.js";
import { errorMiddleware, notFound } from "./middlewares/error.js";
import apiRouter from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: os.tmpdir(),
    limits: { fileSize: 5 * 1024 * 1024 },
    abortOnLimit: true,
  })
);

// Clerk reads the session from the `Authorization: Bearer <token>` header sent by the frontends.
if (clerkConfigured) {
  app.use(clerkMiddleware());
} else {
  console.warn("[auth] CLERK_SECRET_KEY / CLERK_PUBLISHABLE_KEY not set — protected routes will return 503.");
}

app.get("/api/health", (req, res) => res.json({ ok: true, auth: clerkConfigured }));
app.use("/api/v1", apiRouter);

app.use(notFound);
app.use(errorMiddleware);

export default app;
