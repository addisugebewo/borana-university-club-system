import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import "../../staff.css";

async function request(options = {}) {
  const response = await fetch(`${API_URL}/event-approvals.php`, {
    credentials: "include",
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new Error(result.message || "Request failed.");
  return result;
}

export default function EventApprovals() {
  const [events, setEvents] = useState([]);
  const [message, setMessage] = useState("");

  const load = () =>
    request()
      .then((r) => setEvents(r.events))
      .catch((e) => setMessage(e.message));
  useEffect(() => {
    load();
  }, []);

  async function decide(id, decision) {
    if (!window.confirm(`Do you want to ${decision} this event?`)) return;
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: Number(id), decision }),
      });
      setMessage(result.message);
      load();
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <section className="staff-page">
      <h1>Event Approvals</h1>
      {message && <p role="status">{message}</p>}
      {events.length === 0 && <p>No events are waiting.</p>}
      {events.map((e) => (
        <article key={e.id}>
          <h3>{e.title}</h3>
          <p>
            {e.club} · {e.location} · {e.event_date}
          </p>
          <p>{e.description}</p>
          <button type="button" onClick={() => decide(e.id, "approve")}>
            Approve
          </button>{" "}
          <button type="button" onClick={() => decide(e.id, "reject")}>
            Reject
          </button>
        </article>
      ))}
    </section>
  );
}
