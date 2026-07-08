const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export async function previewCsv(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/csv/preview`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to preview CSV");
  }
  return data;
}

export async function importCsv(rows) {
  const res = await fetch(`${API_BASE_URL}/api/csv/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to import CSV");
  }
  return data;
}
