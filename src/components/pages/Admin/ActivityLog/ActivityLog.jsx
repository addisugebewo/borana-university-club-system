import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import "../../staff.css";

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/activity.php`, { credentials: "include" })
      .then((r) => r.json())
      .then((r) => (r.success ? setLogs(r.logs) : setError(r.message)))
      .catch(() => setError("Unable to load the activity log."));
  }, []);

  return (
    <section className="staff-page">
      <h1>Activity Log</h1>
      {error && <p role="status">{error}</p>}
      {!error && logs.length === 0 && <p>No actions recorded yet.</p>}
      {logs.length > 0 && (
        <table cellPadding="10" style={{ width: "100%", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Area</th>
              <th>Action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{l.created_at}</td>
                <td>{l.full_name}</td>
                <td>{l.page}</td>
                <td>{l.method}</td>
                <td>{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
