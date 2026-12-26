import { useState, useEffect } from "react";
import { CalendarDays, MapPin, Clock, Search, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { API_URL, getCurrentUser } from "../../../services/api";
import styles from "./Events.module.css";

const toDate = (value) => new Date(value.replace(" ", "T"));

function Events() {
  const [events, setEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(null);
  const [registered, setRegistered] = useState([]);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`${API_URL}/events.php`);
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load events.");
        }
        setEvents(result.data);

        const user = await getCurrentUser();
        if (user?.role !== "student") return;

        const res = await fetch(`${API_URL}/my-activities.php`, {
          credentials: "include",
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setRegistered(data.events.map((e) => String(e.id)));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const register = async (eventId) => {
    setMessage("");
    setRegistering(eventId);
    try {
      const user = await getCurrentUser();
      if (!user) {
        navigate("/login");
        return;
      }
      if (user.role !== "student") {
        throw new Error("Only student accounts can register for events.");
      }
      const response = await fetch(`${API_URL}/register-event.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Event registration failed.");
      }
      setRegistered((list) => [...list, String(eventId)]);
      setMessage(result.message);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setRegistering(null);
    }
  };

  const term = searchTerm.toLowerCase();
  const filtered = events.filter(
    (e) =>
      ((e.title || "").toLowerCase().includes(term) ||
        (e.location || "").toLowerCase().includes(term)) &&
      (category === "All" || e.category === category),
  );
  const categories = [
    "All",
    ...new Set(events.map((e) => e.category).filter(Boolean)),
  ];

  const label = (event) => {
    if (registered.includes(String(event.id))) return "Registered";
    if (registering === event.id) return "Registering...";
    if (event.is_closed) return "Registration Closed";
    if (event.is_full) return "Event Full";
    return "Register for Event";
  };

  return (
    <section className={styles.eventsPage}>
      <div className={styles.pageHeader}>
        <span>Discover What's Happening</span>
        <h1>University Events</h1>
        <p>
          Explore upcoming events, workshops, competitions, and activities
          happening at Borana University.
        </p>
      </div>

      <div className={styles.filterSection}>
        <div className={styles.searchBox}>
          <Search size={20} />
          <input
            type="text"
            placeholder="Search events by title or location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={styles.categorySelect}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All Categories" : c}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.eventsContainer}>
        <div className={styles.sectionHeading}>
          <h2>Upcoming Events</h2>
          <span>{filtered.length} Events Found</span>
        </div>

        {message && <p role="status">{message}</p>}

        {loading ? (
          <p>Loading events...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <div className={styles.eventsGrid}>
            {filtered.length === 0 && (
              <div className={styles.noResults}>
                <h3>No events found</h3>
                <p>Try another search or select a different category.</p>
              </div>
            )}
            {filtered.map((event) => (
              <div className={styles.eventCard} key={event.id}>
                <div className={styles.eventTop}>
                  <span className={styles.eventCategory}>{event.category}</span>
                  <CalendarDays size={25} />
                </div>
                <h3>{event.title}</h3>
                <p className={styles.eventDescription}>{event.description}</p>
                <div className={styles.eventDetails}>
                  <div>
                    <CalendarDays size={17} />
                    <span>
                      {toDate(event.event_date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div>
                    <Clock size={17} />
                    <span>
                      {toDate(event.event_date).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div>
                    <MapPin size={17} />
                    <span>{event.location}</span>
                  </div>
                </div>
                {event.capacity && (
                  <p>
                    {event.registered_count} of {event.capacity} places taken
                  </p>
                )}
                <button
                  type="button"
                  className={styles.registerButton}
                  onClick={() => register(event.id)}
                  disabled={label(event) !== "Register for Event"}
                >
                  {label(event)}
                  <ArrowRight size={17} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Events;
