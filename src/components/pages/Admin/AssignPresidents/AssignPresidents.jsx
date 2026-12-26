import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import styles from "./AssignPresidents.module.css";

async function request(options = {}) {
  const response = await fetch(`${API_URL}/club-leaders.php`, {
    credentials: "include",
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }
  return result;
}

export default function AssignPresidents() {
  const [data, setData] = useState({ clubs: [], members: [] });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    request()
      .then(setData)
      .catch((e) => setMessage(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function assign(clubId, memberId) {
    if (!window.confirm("Change the president of this club?")) return;
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId, memberId }),
      });
      setMessage(result.message);
      setData(await request());
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function toggle(club) {
    const active = Number(club.is_active) !== 1;
    if (!window.confirm(`${active ? "Activate" : "Deactivate"} ${club.name}?`))
      return;
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId: Number(club.id), active }),
      });
      setMessage(result.message);
      setData(await request());
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <main className={styles.page}>
      <h1>Club Presidents</h1>
      <p className={styles.intro}>
        Choose a president from each club's approved members.
      </p>
      {message && (
        <p role="status" className={styles.message}>
          {message}
        </p>
      )}
      {loading && <p>Loading...</p>}

      <div className={styles.grid}>
        {data.clubs.map((club) => (
          <div key={club.id} className={styles.card}>
            <h2>{club.name}</h2>
            <span
              className={club.president_id ? styles.assigned : styles.vacant}
            >
              {club.president_id ? "Assigned" : "No president"}
            </span>
            <label>
              President
              <select
                value={club.president_id ?? 0}
                onChange={(e) => assign(club.id, Number(e.target.value))}
              >
                <option value={0}>No president</option>
                {data.members
                  .filter((m) => Number(m.club_id) === Number(club.id))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.student_id})
                    </option>
                  ))}
              </select>
            </label>
            <button type="button" onClick={() => toggle(club)}>
              {Number(club.is_active) === 1
                ? "Deactivate club"
                : "Activate club"}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
