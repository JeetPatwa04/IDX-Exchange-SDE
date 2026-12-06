require("dotenv").config(); // must come before anything reads process.env
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const app = express();
app.use(cors());
app.use(express.json());


// Request logger: method, URL, status, response time (ms), and size
const SLOW_MS = 500;

app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const bytes = res.getHeader("content-length");
    const slow = ms >= SLOW_MS ? " SLOW" : "";
    console.log(
      `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ` +
        `${ms.toFixed(1)}ms${bytes ? ` ${bytes}B` : ""}${slow}`
    );
  });
  next();
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

const propertiesRouter = require("./routes/properties"); // load the router from that file
app.use("/api/properties", propertiesRouter); // attach it at this URL prefix

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));