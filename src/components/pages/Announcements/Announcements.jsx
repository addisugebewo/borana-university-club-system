import { useEffect, useState } from "react";
import { API_URL } from "../../../services/api";
import styles from "./Announcements.module.css";

const formatDate = (value) =>
  new Date(value.replace(" ", "T")).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

function Announcements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${API_URL}/announcements.php`);
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load announcements.");
        }
        setAnnouncements(result.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className={styles.page}>
      <section className={styles.header}>
        <h1>University Announcements</h1>
        <p>
          Stay informed about important news, activities, and updates from
          Borana University.
        </p>
      </section>

      <section className={styles.container}>
        <h2>Latest Announcements</h2>

        {loading && <p>Loading announcements...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && announcements.length === 0 && (
          <p>There are no announcements yet.</p>
        )}

        <div className={styles.list}>
          {announcements.map((a) => (
            <article key={a.id} className={styles.card}>
              <span className={styles.category}>{a.category}</span>
              <h3>{a.title}</h3>
              {/* pre-line keeps the line breaks typed by the admin */}
              <p style={{ whiteSpace: "pre-line" }}>{a.body}</p>
              <small>Published: {formatDate(a.publish_at)}</small>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Announcements;
