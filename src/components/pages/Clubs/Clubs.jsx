import { Users, ArrowRight, Search } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, getCurrentUser } from "../../../services/api";
import styles from "./Clubs.module.css";

const LABELS = { approved: "Joined", pending: "Pending", rejected: "Rejected" };

function Clubs() {
  const [clubs, setClubs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statuses, setStatuses] = useState({}); // club id -> status
  const [applying, setApplying] = useState(null);
  const [messages, setMessages] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${API_URL}/clubs.php`);
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load clubs.");
        }
        const list = result.data || [];
        setClubs(list);

        const user = await getCurrentUser();
        if (user?.role !== "student") return;

        const res = await fetch(`${API_URL}/my-activities.php`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || "Unable to load your memberships.");
        }

        const found = {};
        (data.clubs || []).forEach((c) => (found[c.id] = "approved"));
        // Applications are identified by club name
        (data.applications || []).forEach((a) => {
          const club = list.find((c) => c.name === a.name);
          if (club) found[club.id] = a.status;
        });
        setStatuses(found);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const apply = async (clubId) => {
    setApplying(clubId);
    setMessages((m) => ({ ...m, [clubId]: "" }));
    try {
      const user = await getCurrentUser();
      if (!user) {
        navigate("/login");
        return;
      }
      if (user.role !== "student") {
        throw new Error("Only student accounts can apply.");
      }

      const response = await fetch(`${API_URL}/join-club.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to apply.");
      }

      setStatuses((s) => ({ ...s, [clubId]: "pending" }));
      setMessages((m) => ({ ...m, [clubId]: result.message }));
    } catch (err) {
      setMessages((m) => ({ ...m, [clubId]: err.message }));
    } finally {
      setApplying(null);
    }
  };

  const leave = async (clubId) => {
    if (!window.confirm("Leave this club or cancel your application?")) return;
    try {
      const response = await fetch(`${API_URL}/leave-club.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubId }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message);
      // Reload so the status and member count are correct
      window.location.reload();
    } catch (err) {
      setMessages((m) => ({ ...m, [clubId]: err.message }));
    }
  };

  const term = searchTerm.toLowerCase();
  const filtered = clubs.filter(
    (c) =>
      (c.name || "").toLowerCase().includes(term) ||
      (c.category || "").toLowerCase().includes(term),
  );

  return (
    <section className={styles.clubsPage}>
      <div className={styles.pageHeader}>
        <span>Discover Your Community</span>
        <h1>Explore Student Clubs</h1>
        <p>
          Find communities that match your interests, develop new skills, and
          connect with other students at Borana University.
        </p>
      </div>

      <div className={styles.searchSection}>
        <div className={styles.searchBox}>
          <Search size={20} />
          <input
            type="text"
            placeholder="Search clubs by name or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.clubsContainer}>
        <div className={styles.sectionHeading}>
          <h2>Available Clubs</h2>
          <span>{filtered.length} Clubs</span>
        </div>

        {loading ? (
          <p>Loading clubs...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <div className={styles.clubsGrid}>
            {filtered.length === 0 && (
              <div className={styles.noResults}>
                <h3>No clubs found</h3>
                <p>Try searching with another club name or category.</p>
              </div>
            )}
            {filtered.map((club) => (
              <div className={styles.clubCard} key={club.id}>
                <div className={styles.clubIcon}>
                  <Users size={32} />
                </div>
                <span className={styles.category}>{club.category}</span>
                <h3>{club.name}</h3>
                <p>{club.description}</p>
                <div className={styles.clubFooter}>
                  <span>
                    <Users size={16} />
                    {club.members} Members
                  </span>
                  <button
                    type="button"
                    className={styles.viewButton}
                    onClick={() => apply(club.id)}
                    disabled={
                      applying === club.id || Boolean(statuses[club.id])
                    }
                  >
                    {applying === club.id
                      ? "Applying..."
                      : LABELS[statuses[club.id]] || "Apply to Join"}
                    <ArrowRight size={16} />
                  </button>
                </div>
                {["approved", "pending"].includes(statuses[club.id]) && (
                  <button
                    type="button"
                    className={styles.viewButton}
                    onClick={() => leave(club.id)}
                  >
                    {statuses[club.id] === "pending"
                      ? "Cancel Application"
                      : "Leave Club"}
                  </button>
                )}
                {messages[club.id] && <p role="status">{messages[club.id]}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Clubs;
