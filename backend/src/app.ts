import cors from "cors";
import express from "express";
import helmet from "helmet";
import { apiRouter } from "./routes.js";
import { adminRouter } from "./admin-routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "eclora-api",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/admin", adminRouter);
app.use("/api/v1", apiRouter);

app.use((_request, response) => {
  response.status(404).json({ error: "Route introuvable." });
});

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error("API error:", error);
  response.status(500).json({ error: "Une erreur est survenue." });
});

export { app };
