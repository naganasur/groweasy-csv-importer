const express = require("express");
const multer = require("multer");
const { parse } = require("csv-parse/sync");
const { extractCrmRecords } = require("../services/aiExtractionService");

const router = express.Router();

// Keep uploads in memory — we never need to persist the raw file to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB, matches the CRM's own upload widget
  fileFilter: (req, file, cb) => {
    const isCsv =
      file.mimetype === "text/csv" ||
      file.mimetype === "application/vnd.ms-excel" ||
      file.originalname.toLowerCase().endsWith(".csv");
    if (!isCsv) return cb(new Error("Only .csv files are supported"));
    cb(null, true);
  },
});

/**
 * POST /api/csv/preview
 * Parses the uploaded CSV and returns raw rows for the frontend preview table.
 * Explicitly does NOT call the AI — the assignment requires no AI processing at this step.
 */
router.post("/preview", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Attach a CSV under field name 'file'." });
    }

    const content = req.file.buffer.toString("utf-8");
    const rows = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true, // messy real-world CSVs sometimes have ragged rows
    });

    if (rows.length === 0) {
      return res.status(400).json({ error: "The CSV appears to be empty or has no data rows." });
    }

    const headers = Object.keys(rows[0]);

    return res.json({
      headers,
      rows,
      totalRows: rows.length,
    });
  } catch (err) {
    return res.status(400).json({ error: `Failed to parse CSV: ${err.message}` });
  }
});

/**
 * POST /api/csv/import
 * Body: { rows: [ {...raw csv row...}, ... ] }  (as returned by /preview, possibly re-sent)
 * Runs the AI extraction/mapping step in batches and returns the CRM-formatted result.
 * This is only ever called after the user clicks "Confirm" on the frontend.
 */
router.post("/import", express.json({ limit: "10mb" }), async (req, res) => {
  try {
    const { rows } = req.body;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: "Request body must include a non-empty 'rows' array." });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "Server is missing GEMINI_API_KEY. Set it in the backend .env file.",
      });
    }

    const result = await extractCrmRecords(rows);

    return res.json({
      records: result.records,
      skipped: result.skipped,
      totalImported: result.totalImported,
      totalSkipped: result.totalSkipped,
      totalReceived: rows.length,
      batchErrors: result.batchErrors,
    });
  } catch (err) {
    console.error("Import error:", err);
    return res.status(500).json({ error: `AI extraction failed: ${err.message}` });
  }
});

module.exports = router;
