require("dotenv").config();
const express = require("express");
const cors = require("cors");
const csvRoutes = require("./routes/csvRoutes");

const app = express();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: allowedOrigins,
  })
);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/csv", csvRoutes);

// Central error handler — catches multer errors (e.g. file too large) and anything unhandled.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`GrowEasy CSV Importer backend running on port ${PORT}`);
});
