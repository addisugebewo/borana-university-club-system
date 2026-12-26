import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import styles from "./Reports.module.css";

// Download rows as a CSV file, which Excel can open
function downloadCsv(name, rows) {
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@]/.test(text)) text = "'" + text; // stop spreadsheet formulas
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) =>
    r.map(cell).join(","),
  );
  const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${name}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function Table({ title, file, rows }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <h2>{title}</h2>
        {rows.length > 0 && (
          <button type="button" onClick={() => downloadCsv(file, rows)}>
            Export to Excel (CSV)
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <p>No data yet.</p>
      ) : (
        <div className={styles.scroll}>
          <table>
            <thead>
              <tr>
                {Object.keys(rows[0]).map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {Object.values(row).map((v, j) => (
                    <td key={j}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Reports() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/reports.php`, { credentials: "include" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load reports.");
        }
        setData(result);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.cardHeader}>
        <h1>Reports and Statistics</h1>
        <button type="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading reports...</p>}

      {data && (
        <>
          <div className={styles.stats}>
            {Object.entries(data.summary).map(([label, value]) => (
              <div key={label} className={styles.stat}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <Table title="Club Membership" file="club-report" rows={data.clubs} />
          <Table
            title="Event Registrations"
            file="event-report"
            rows={data.events}
          />
        </>
      )}
    </main>
  );
}
