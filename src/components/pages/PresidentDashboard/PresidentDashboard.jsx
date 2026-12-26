import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../../../services/api";
import styles from "./PresidentDashboard.module.css";

export default function PresidentDashboard() {
  const [clubs, setClubs] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/president.php`, { credentials: "include" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load your dashboard.");
        }
        setClubs(result.clubs);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <main className={styles.page}>
      <h1>President Dashboard</h1>
      {error && <p role="alert">{error}</p>}
      {!clubs && !error && <p>Loading...</p>}

      {clubs?.map((club) => (
        <section key={club.id} className={styles.card}>
          <h2>{club.name}</h2>
          <p>
            {club.category}: {club.description}
          </p>
          <div className={styles.stats}>
            <span>
              <strong>{club.members.length}</strong> Members
            </span>
            <span>
              <strong>{club.pending}</strong> Pending applications
            </span>
          </div>
          <Link to="/applications" className={styles.button}>
            Review applications
          </Link>{" "}
          <Link to="/president/events" className={styles.button}>
            Propose an event
          </Link>
          <h3>Members</h3>
          {club.members.length === 0 ? (
            <p>No approved members yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Student ID</th>
                </tr>
              </thead>
              <tbody>
                {club.members.map((m) => (
                  <tr key={m.student_id}>
                    <td>{m.full_name}</td>
                    <td>{m.student_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </main>
  );
}
