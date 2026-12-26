import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../../../services/api";
import "../../staff.css";

const get = async (file) => {
  const response = await fetch(`${API_URL}/${file}`, {
    credentials: "include",
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error(result.message);
  return result;
};

export default function StaffDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([get("reports.php"), get("event-approvals.php")])
      .then(([report, approvals]) =>
        setStats({
          ...report.summary,
          "Events awaiting approval": approvals.events.length,
          "Upcoming events": report.events.filter(
            (e) => e.Status === "upcoming",
          ).length,
        }),
      )
      .catch((e) => setError(e.message));
  }, []);

  return (
    <section className="staff-page">
      <h1>Student Affairs Dashboard</h1>
      {error && <p role="status">{error}</p>}
      {!stats && !error && <p>Loading...</p>}
      {stats &&
        Object.entries(stats).map(([label, value]) => (
          <article key={label}>
            <strong>{value}</strong> {label}
          </article>
        ))}
      <p>
        <Link to="/admin/approvals">Approve events</Link> ·{" "}
        <Link to="/admin/announcements">Announcements</Link> ·{" "}
        <Link to="/admin/reports">Reports</Link>
      </p>
    </section>
  );
}
