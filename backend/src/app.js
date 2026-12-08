import cors from "cors";
import express from "express";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";
import requestLogger from "./middleware/requestLogger.js";

const app = express();
const configuredClientOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function isLocalViteOrigin(origin) {
  try {
    const url = new URL(origin);
    return (
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname) &&
      Number(url.port) >= 5173 &&
      Number(url.port) <= 5199
    );
  } catch {
    return false;
  }
}

app.use(requestLogger);
app.use(
  cors({
    origin(origin, callback) {
      const allowed =
        !origin ||
        configuredClientOrigins.includes(origin) ||
        (process.env.NODE_ENV !== "production" && isLocalViteOrigin(origin));
      callback(null, allowed);
    },
  }),
);
app.use(express.json());

app.get("/api/health", (request, response) => {
  response.json({ success: true, data: { status: "ok" } });
});
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
