"use client";

import { useCallback, useRef, useState } from "react";

export default function UploadStep({ onFileSelected, error }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const handleFiles = useCallback(
    (files) => {
      const file = files?.[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".csv")) {
        onFileSelected(null, "Only .csv files are supported.");
        return;
      }
      onFileSelected(file, null);
    },
    [onFileSelected]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-14 text-center transition-colors
          ${isDragging ? "border-forest bg-forest/5" : "border-line bg-panel hover:border-forest/50"}`}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-forest/10">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7 text-forest"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
        </div>
        <p className="font-display text-lg font-semibold text-ink">Drop your CSV here</p>
        <p className="mt-1 text-sm text-ink/60">or click to browse files — max 5MB</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-clay/10 px-4 py-3 text-sm text-clay">{error}</p>
      )}

      <p className="mt-4 text-center text-xs text-ink/50">
        Works with Facebook Lead exports, Google Ads exports, Excel sheets, other CRM exports, or
        any manually created spreadsheet — column names don't need to match anything specific.
      </p>
    </div>
  );
}
