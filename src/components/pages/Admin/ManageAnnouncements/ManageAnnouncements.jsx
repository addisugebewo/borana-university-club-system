import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import "../../staff.css";

const URL = `${API_URL}/admin-announcements.php`;
const CATEGORIES = [
  "University News",
  "Club Announcements",
  "Event Announcements",
  "Academic Announcements",
  "Student Activities",
];
const EMPTY = {
  title: "",
  body: "",
  category: CATEGORIES[0],
  status: "draft",
  publish_at: "",
  expires_at: "",
};
const toInput = (v) => (v ? v.replace(" ", "T").slice(0, 16) : "");

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "include", ...options });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }
  return result;
}

export default function ManageAnnouncements() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState("");

  const load = () =>
    request(URL)
      .then((r) => setItems(r.data))
      .catch((e) => setMessage(e.message));

  useEffect(() => {
    load();
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function save(e) {
    e.preventDefault();
    try {
      const result = await request(URL, {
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

  async function remove(id) {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      const result = await request(`${URL}?id=${id}`, { method: "DELETE" });
      setMessage(result.message);
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  const edit = (a) =>
    setForm({
      ...a,
      publish_at: toInput(a.publish_at),
      expires_at: toInput(a.expires_at),
    });

  return (
    <section className="staff-page">
      <h1>Manage Announcements</h1>
      {message && <p role="status">{message}</p>}

      <form onSubmit={save} style={{ display: "grid", gap: "0.6rem" }}>
        <input
          name="title"
          placeholder="Title"
          maxLength={200}
          value={form.title}
          onChange={change}
          required
        />
        <textarea
          name="body"
          placeholder="Announcement text"
          rows={5}
          value={form.body}
          onChange={change}
          required
        />
        <select name="category" value={form.category} onChange={change}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <label>
          Publish date{" "}
          <input
            type="datetime-local"
            name="publish_at"
            value={form.publish_at}
            onChange={change}
            required
          />
        </label>
        <label>
          Expiry date (optional){" "}
          <input
            type="datetime-local"
            name="expires_at"
            value={form.expires_at}
            onChange={change}
          />
        </label>
        <select name="status" value={form.status} onChange={change}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </select>
        <button type="submit">{form.id ? "Update" : "Save"}</button>
        {form.id && (
          <button type="button" onClick={() => setForm(EMPTY)}>
            Cancel editing
          </button>
        )}
      </form>

      {items.map((a) => (
        <article key={a.id}>
          <h3>{a.title}</h3>
          <p>
            {a.category} · {a.status} · {a.publish_at}
          </p>
          <button type="button" onClick={() => edit(a)}>
            Edit
          </button>{" "}
          <button type="button" onClick={() => remove(a.id)}>
            Delete
          </button>
        </article>
      ))}
    </section>
  );
}
