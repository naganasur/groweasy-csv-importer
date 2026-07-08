"use client";

export default function DataTable({ columns, rows, maxHeight = "60vh", emptyLabel = "No rows" }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-panel p-10 text-center text-sm text-ink/50">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div
      className="overflow-auto rounded-xl border border-line bg-panel shadow-soft"
      style={{ maxHeight }}
    >
      <table className="w-full min-w-max border-collapse text-sm">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                className="sticky-th whitespace-nowrap border-b border-line bg-mist px-4 py-3 text-left font-medium text-ink/70"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-line/70 last:border-0 hover:bg-forest/5">
              {columns.map((col) => (
                <td key={col} className="whitespace-nowrap px-4 py-2.5 text-ink/90">
                  {row[col] === undefined || row[col] === null || row[col] === ""
                    ? <span className="text-ink/30">—</span>
                    : String(row[col])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
