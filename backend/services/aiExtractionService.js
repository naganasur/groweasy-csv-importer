const { buildSystemPrompt, buildBatchUserPrompt } = require("../utils/promptBuilder");
const { sanitizeRecord, hasContactInfo } = require("../utils/validator");

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || "15", 10);
const MAX_RETRIES = 2;

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

function chunk(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Calls the Gemini API for a single batch and returns { records, skipped }.
 * Retries on transient failures or malformed JSON responses.
 */
async function extractBatch(rows, startIndex, systemPrompt, attempt = 1) {
  try {
    const userPrompt = buildBatchUserPrompt(rows, startIndex);

    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API returned ${response.status}: ${errBody}`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error("Gemini returned no text content");
    }

    const parsed = JSON.parse(rawText);
    const records = Array.isArray(parsed.records) ? parsed.records : [];
    const skipped = Array.isArray(parsed.skipped) ? parsed.skipped : [];

    return { records, skipped, batchError: null };
  } catch (err) {
    if (attempt <= MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
      return extractBatch(rows, startIndex, systemPrompt, attempt + 1);
    }

    const skipped = rows.map((_, i) => ({
      row_index: startIndex + i,
      reason: `AI extraction failed for this batch after ${MAX_RETRIES} retries: ${err.message}`,
    }));

    return { records: [], skipped, batchError: err.message };
  }
}

async function extractCrmRecords(rows) {
  const systemPrompt = buildSystemPrompt();
  const batches = chunk(rows, BATCH_SIZE);

  const allRecords = [];
  const allSkipped = [];
  const batchErrors = [];

  let cursor = 0;
  for (const batch of batches) {
    const startIndex = cursor;
    cursor += batch.length;

    const { records, skipped, batchError } = await extractBatch(batch, startIndex, systemPrompt);

    if (batchError) {
      batchErrors.push({ startIndex, size: batch.length, error: batchError });
    }

    for (const rec of records) {
      const clean = sanitizeRecord(rec);
      if (hasContactInfo(clean)) {
        allRecords.push(clean);
      } else {
        allSkipped.push({ reason: "No email or mobile number after AI mapping" });
      }
    }

    for (const s of skipped) {
      allSkipped.push({ row_index: s.row_index, reason: s.reason || "Skipped by AI" });
    }
  }

  return {
    records: allRecords,
    skipped: allSkipped,
    totalImported: allRecords.length,
    totalSkipped: allSkipped.length,
    batchErrors,
  };
}

module.exports = { extractCrmRecords };