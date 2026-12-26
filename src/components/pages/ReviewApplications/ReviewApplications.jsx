import { useEffect, useState } from "react";
import { API_URL } from "../../../services/api";
import "../staff.css";

export default function ReviewApplications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function request(options = {}) {
    const response = await fetch(`${API_URL}/memberships.php`, {
      credentials: "include",
      ...options,
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Request failed.");
    }
    return result;
  }

  useEffect(() => {
    request()
      .then((r) => setItems(r.data))
      .catch((e) => setMessage(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function review(membershipId, status) {
    if (!window.confirm(`Mark this application as ${status}?`)) return;
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ membershipId, status }),
      });
      setItems((list) => list.filter((i) => i.id !== membershipId));
      setMessage(result.message);
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <section className="staff-page">
      <h1>Membership Applications</h1>
      {message && <p role="status">{message}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : items.length === 0 ? (
        <p>No pending applications to show.</p>
      ) : (
        <table cellPadding="10" style={{ width: "100%", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Student</th>
              <th>Student ID</th>
              <th>Club</th>
              <th>Applied</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>{i.full_name}</td>
                <td>{i.student_id}</td>
                <td>{i.club_name}</td>
                <td>{i.applied_at}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => review(i.id, "approved")}
                  >
                    Approve
                  </button>{" "}
                  <button
                    type="button"
                    onClick={() => review(i.id, "rejected")}
                  >
                    Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
