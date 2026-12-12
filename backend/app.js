const express = require("express");
const cors = require("cors");
const pool = require("./db");
const requestLogger = require("./middleware/requestLogger");
const propertiesRouter = require("./routes/properties");

// The app is built here and exported WITHOUT listening, so tests can drive it with
// Supertest. server.js is the only file that opens a port.
const app = express();

app.use(cors());
app.use(express.json());

// Jest sets NODE_ENV=test; skip the logger then so test output stays readable.
if (process.env.NODE_ENV !== "test") {
  app.use(requestLogger);
}

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

app.use("/api/properties", propertiesRouter);

module.exports = app;