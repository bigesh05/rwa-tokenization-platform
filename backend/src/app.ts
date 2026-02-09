// backend/src/app.ts
import * as express from "express";
import * as cors from "cors";
import routes from "./routes";

const app = express();

// ✅ CORS – allow Next.js frontend
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// ✅ Parse JSON bodies
app.use(express.json());

// ✅ Health check (optional but recommended)
app.get("/", (_req, res) => {
  res.json({ status: "API is running 🚀" });
});

// ✅ API routes
app.use("/api", routes);

// ❌ 404 handler (prevents HTML fallbacks)
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
