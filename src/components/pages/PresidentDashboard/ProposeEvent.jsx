import { useEffect, useState } from "react";
import { API_URL } from "../../../services/api";
import "../staff.css";

const EMPTY = {
  club_id: "",
  title: "",
  description: "",
  location: "",
  event_date: "",
  capacity: "",
};

async function request(options = {}) {
  const response = await fetch(`${API_URL}/president-events.php`, {
    credentials: "include",
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new Error(result.message || "Request failed.");
  return result;
}

export default function ProposeEvent() {
  const [data, setData] = useState({ clubs: [], events: [] });
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState("");

  const load = () =>
    request()
      .then(setData)
      .catch((e) => setMessage(e.message));
  useEffect(() => {
    load();
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const field = (name, extra) => (
    <input name={name} value={form[name]} onChange={change} {...extra} />
  );

  async function send(e) {
    e.preventDefault();
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setMessage(result.message);
      setForm(EMPTY);
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <section className="staff-page">
      <h1>Propose an Event</h1>
      {message && <p role="status">{message}</p>}
      <form onSubmit={send} style={{ display: "grid", gap: "0.6rem" }}>
        <select name="club_id" value={form.club_id} onChange={change} required>
          <option value="">Choose your club</option>
          {data.clubs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {field("title", {
          placeholder: "Event title",
          maxLength: 200,
          required: true,
        })}
        <textarea
          name="description"
          placeholder="Description"
          rows={4}
          value={form.description}
          onChange={change}
          required
        />
        {field("location", {
          placeholder: "Location",
          maxLength: 200,
          required: true,
        })}
        <label>
          Date and time{" "}
          {field("event_date", { type: "datetime-local", required: true })}
        </label>
        {field("capacity", {
          type: "number",
          min: 1,
          placeholder: "Capacity (optional)",
        })}
        <button type="submit">Send for approval</button>
      </form>

      <h2>My club events</h2>
      {data.events.map((e) => (
        <article key={e.id}>
          <strong>{e.title}</strong>
          <p>
            {e.event_date} ·{" "}
            {e.status === "cancelled" ? "rejected or cancelled" : e.status}
          </p>
        </article>
      ))}
    </section>
  );
}
