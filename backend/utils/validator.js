const {
  CRM_FIELDS,
  ALLOWED_CRM_STATUS,
  ALLOWED_DATA_SOURCE,
} = require("./crmSchema");

/**
 * Defense-in-depth: LLMs occasionally hallucinate a value outside the allowed enum,
 * or omit a key. We never trust AI output blindly for a CRM system — normalize here.
 */
function sanitizeRecord(raw) {
  const record = {};

  for (const field of CRM_FIELDS) {
    const value = raw?.[field];
    record[field] = value === undefined || value === null ? "" : String(value).trim();
  }

  if (!ALLOWED_CRM_STATUS.includes(record.crm_status)) {
    record.crm_status = "";
  }

  if (!ALLOWED_DATA_SOURCE.includes(record.data_source)) {
    record.data_source = "";
  }

  // Guard against stray newlines breaking CSV re-export downstream.
  record.crm_note = record.crm_note.replace(/\r?\n/g, "\\n");
  record.description = record.description.replace(/\r?\n/g, "\\n");

  return record;
}

/**
 * A record with neither email nor mobile number is not usable — skip it even if the
 * AI forgot to flag it, per the assignment's rule 7.
 */
function hasContactInfo(record) {
  return Boolean(record.email) || Boolean(record.mobile_without_country_code);
}

module.exports = { sanitizeRecord, hasContactInfo };
