"use client";

import { useMemo, useState } from "react";
import UploadStep from "@/components/UploadStep";
import DataTable from "@/components/DataTable";
import { previewCsv, importCsv } from "@/lib/api";

const CRM_COLUMNS = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
];

const STEPS = ["Upload", "Preview", "Confirm", "Result"];

export default function Home() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  const [previewData, setPreviewData] = useState(null); // { headers, rows, totalRows }
  const [isPreviewing, setIsPreviewing] = useState(false);

  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importResult, setImportResult] = useState(null); // { records, skipped, totalImported, totalSkipped }

  const previewColumns = useMemo(() => previewData?.headers || [], [previewData]);

  async function handleFileSelected(selectedFile, err) {
    setUploadError(err);
    if (!selectedFile) return;

    setFile(selectedFile);
    setIsPreviewing(true);
    try {
      const data = await previewCsv(selectedFile);
      setPreviewData(data);
      setStep(1);
    } catch (e) {
      setUploadError(e.message);
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleConfirmImport() {
    if (!previewData?.rows?.length) return;
    setStep(2);
    setIsImporting(true);
    setImportError(null);
    try {
      const result = await importCsv(previewData.rows);
      setImportResult(result);
      setStep(3);
    } catch (e) {
      setImportError(e.message);
    } finally {
      setIsImporting(false);
    }
  }

  function handleReset() {
    setStep(0);
    setFile(null);
    setUploadError(null);
    setPreviewData(null);
    setImportResult(null);
    setImportError(null);
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wide text-forest">GrowEasy</p>
          <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
            AI CSV Lead Importer
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink/60">
            Upload any lead CSV — Facebook, Google Ads, Excel, or a manual sheet — and let AI map
            it into the GrowEasy CRM format automatically.
          </p>
        </header>

        <StepIndicator step={step} />

        <div className="mt-8">
          {step === 0 && (
            <UploadStep onFileSelected={handleFileSelected} error={uploadError} />
          )}

          {isPreviewing && (
            <p className="mt-6 text-center text-sm text-ink/50">Parsing your CSV…</p>
          )}

          {step === 1 && previewData && (
            <section>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    Preview — {previewData.totalRows} rows
                  </h2>
                  <p className="text-sm text-ink/50">
                    {file?.name} — nothing has been sent to AI yet. Review, then confirm.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleReset}
                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink/70 hover:bg-mist"
                  >
                    Choose a different file
                  </button>
                  <button
                    onClick={handleConfirmImport}
                    className="rounded-lg bg-forest px-5 py-2 text-sm font-medium text-white shadow-soft hover:bg-forestDark"
                  >
                    Confirm &amp; Import with AI
                  </button>
                </div>
              </div>
              <DataTable columns={previewColumns} rows={previewData.rows} />
            </section>
          )}

          {step === 2 && (
            <div className="flex flex-col items-center justify-center gap-4 py-24">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-forest/20 border-t-forest" />
              <p className="font-display text-lg text-ink/80">
                AI is mapping your leads into CRM format…
              </p>
              <p className="text-sm text-ink/50">
                Processing {previewData?.totalRows} rows in batches — this can take a little while
                for large files.
              </p>
              {importError && (
                <p className="mt-2 rounded-lg bg-clay/10 px-4 py-3 text-sm text-clay">
                  {importError}
                </p>
              )}
            </div>
          )}

          {step === 3 && importResult && (
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold">Import complete</h2>
                <button
                  onClick={handleReset}
                  className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink/70 hover:bg-mist"
                >
                  Import another CSV
                </button>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatCard label="Total received" value={importResult.totalReceived} tone="ink" />
                <StatCard label="Imported" value={importResult.totalImported} tone="forest" />
                <StatCard label="Skipped" value={importResult.totalSkipped} tone="clay" />
                <StatCard
                  label="Batch errors"
                  value={importResult.batchErrors?.length || 0}
                  tone="amber"
                />
              </div>

              <h3 className="mb-2 font-display text-base font-semibold">
                Imported CRM records ({importResult.records.length})
              </h3>
              <DataTable
                columns={CRM_COLUMNS}
                rows={importResult.records}
                emptyLabel="No records were successfully mapped."
              />

              {importResult.skipped?.length > 0 && (
                <>
                  <h3 className="mb-2 mt-8 font-display text-base font-semibold">
                    Skipped rows ({importResult.skipped.length})
                  </h3>
                  <DataTable
                    columns={["row_index", "reason"]}
                    rows={importResult.skipped}
                    maxHeight="40vh"
                  />
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

function StepIndicator({ step }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium
              ${i <= step ? "bg-forest text-white" : "bg-mist text-ink/40"}`}
          >
            {i + 1}
          </span>
          <span className={i <= step ? "text-ink" : "text-ink/40"}>{label}</span>
          {i < STEPS.length - 1 && <span className="mx-1 text-ink/20">—</span>}
        </li>
      ))}
    </ol>
  );
}

function StatCard({ label, value, tone }) {
  const toneClasses = {
    ink: "text-ink",
    forest: "text-forest",
    clay: "text-clay",
    amber: "text-amber",
  };
  return (
    <div className="rounded-xl border border-line bg-panel p-4 shadow-soft">
      <p className="text-xs uppercase tracking-wide text-ink/50">{label}</p>
      <p className={`font-display text-2xl font-semibold ${toneClasses[tone]}`}>{value}</p>
    </div>
  );
}
