import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Edit, Trash2, X } from "lucide-react";

import { API_URL } from "../../../../services/api";
import styles from "./ManageEvents.module.css";

const EMPTY = {
  title: "",
  description: "",
  category: "",
  location: "",
  event_date: "",
  end_time: "",
  registration_deadline: "",
  capacity: "",
  status: "published",
};

const STATUSES = ["draft", "pending", "published", "cancelled", "completed"];

// "2027-01-15 09:00:00" -> "2027-01-15T09:00" for date inputs
const toInput = (value) => (value ? value.replace(" ", "T").slice(0, 16) : "");

const formatDate = (value) =>
  new Date(value.replace(" ", "T")).toLocaleString();

function ManageEvents() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY);

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${API_URL}/admin-events.php`, {
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to load events.");
      }
      setEvents(result.events);
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    const initializePage = async () => {
      try {
        const response = await fetch(`${API_URL}/check-session.php`, {
          credentials: "include",
        });
        const result = await response.json();
        if (!response.ok || !result.loggedIn) {
          navigate("/login", { replace: true });
          return;
        }
        if (result.student.role !== "admin") {
          navigate("/student-dashboard", { replace: true });
          return;
        }
        await fetchEvents();
      } catch (error) {
        console.error(error);
        setMessage("Unable to verify administrator access.");
      } finally {
        setLoading(false);
      }
    };
    initializePage();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData(EMPTY);
    setMessage("");
    setShowForm(true);
  };

  const handleEdit = (event) => {
    setEditingId(event.id);
    setFormData({
      title: event.title || "",
      description: event.description || "",
      category: event.category || "",
      location: event.location || "",
      event_date: toInput(event.event_date),
      end_time: toInput(event.end_time),
      registration_deadline: toInput(event.registration_deadline),
      capacity: event.capacity ?? "",
      status: event.status,
    });
    setMessage("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = editingId ? { ...formData, id: editingId } : formData;
    try {
      const response = await fetch(`${API_URL}/admin-events.php`, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Operation failed.");
      }
      setMessage(result.message);
      setShowForm(false);
      setEditingId(null);
      await fetchEvents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      const response = await fetch(`${API_URL}/admin-events.php?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Unable to delete event.");
      }
      setMessage(result.message);
      await fetchEvents();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // A helper for the text and date inputs
  const field = (label, name, type = "text", extra = {}) => (
    <>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        type={type}
        name={name}
        value={formData[name]}
        onChange={handleChange}
        {...extra}
      />
    </>
  );

  if (loading) {
    return <h2>Loading events...</h2>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Manage Events</h1>
            <p>Add, update, and manage university events.</p>
          </div>
          <button onClick={handleAdd} className={styles.addButton}>
            <Plus size={20} />
            Add New Event
          </button>
        </div>

        {message && <div className={styles.message}>{message}</div>}

        {showForm && (
          <section className={styles.formSection}>
            <div className={styles.formHeader}>
              <h2>{editingId ? "Edit Event" : "Add New Event"}</h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={styles.closeButton}
                aria-label="Close form"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {field("Event Title", "title", "text", { required: true })}

              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
              />

              {field("Category", "category", "text", { required: true })}
              {field("Location", "location", "text", { required: true })}
              {field("Start Date and Time", "event_date", "datetime-local", {
                required: true,
              })}
              {field("End Time (optional)", "end_time", "datetime-local")}
              {field(
                "Registration Deadline (optional)",
                "registration_deadline",
                "datetime-local",
              )}
              {field("Capacity (empty means no limit)", "capacity", "number", {
                min: 1,
              })}

              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <button type="submit" className={styles.saveButton}>
                {editingId ? "Update Event" : "Save Event"}
              </button>
            </form>
          </section>
        )}

        <section className={styles.eventSection}>
          <h2>University Events ({events.length})</h2>

          {events.length === 0 ? (
            <p>No events found.</p>
          ) : (
            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Event Title</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Event Date</th>
                    <th>Capacity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event.id}>
                      <td>{event.id}</td>
                      <td>{event.title}</td>
                      <td>{event.category}</td>
                      <td>{event.location}</td>
                      <td>{formatDate(event.event_date)}</td>
                      <td>{event.capacity ?? "No limit"}</td>
                      <td>{event.status}</td>
                      <td>
                        <div className={styles.actions}>
                          <button
                            onClick={() => handleEdit(event)}
                            className={styles.editButton}
                          >
                            <Edit size={16} />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(event.id)}
                            className={styles.deleteButton}
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ManageEvents;
