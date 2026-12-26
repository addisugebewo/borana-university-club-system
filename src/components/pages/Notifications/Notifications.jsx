import { useEffect, useState } from "react";
import { API_URL } from "../../../services/api";
import styles from "./Notifications.module.css";

const URL = `${API_URL}/notifications.php`;

async function request(options = {}) {
  const response = await fetch(URL, { credentials: "include", ...options });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }
  return result;
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    request()
      .then((r) => setItems(r.data))
      .catch((e) => setMessage(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function markRead(id) {
    try {
      await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setItems((list) =>
        list.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)),
      );
      window.dispatchEvent(new Event("notifications-changed"));
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.header}>
        <h1>Notifications</h1>
        <p>Updates about your clubs and applications.</p>
      </section>

      <section className={styles.container}>
        {message && (
          <p role="status" className={styles.message}>
            {message}
          </p>
        )}
        {loading && <p>Loading...</p>}
        {!loading && !message && items.length === 0 && (
          <p>No notifications yet.</p>
        )}

        <div className={styles.list}>
          {items.map((n) => (
            <article
              key={n.id}
              className={Number(n.is_read) ? styles.card : styles.unread}
            >
              <div>
                {n.message}
                <small>{n.created_at}</small>
              </div>
              {!Number(n.is_read) && (
                <button
                  type="button"
                  className={styles.button}
                  onClick={() => markRead(n.id)}
                >
                  Mark as read
                </button>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
