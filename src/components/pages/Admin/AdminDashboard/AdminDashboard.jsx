import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ShieldCheck, Users, CalendarDays, Settings } from "lucide-react";

import styles from "./AdminDashboard.module.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const verifyAdmin = async () => {
      try {
        const response = await fetch(
          "http://localhost/borana-api/api/check-session.php",
          {
            method: "GET",
            credentials: "include",
          },
        );

        const result = await response.json();

        // User is not logged in
        if (!response.ok || !result.loggedIn) {
          navigate("/login", { replace: true });
          return;
        }

        // User is logged in but is not an administrator
        if (result.student.role !== "admin") {
          navigate("/student-dashboard", { replace: true });
          return;
        }

        // User is an administrator
        setAdmin(result.student);
      } catch (error) {
        console.error("Admin verification failed:", error);
        setError("Unable to verify your account. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    verifyAdmin();
  }, [navigate]);

  if (loading) {
    return <h2>Verifying administrator access...</h2>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!admin) {
    return null;
  }

  return (
    <main className={styles.dashboard}>
      <div className={styles.container}>
        <section className={styles.welcome}>
          <ShieldCheck size={45} />

          <h1>Administrator Dashboard</h1>

          <p>
            Welcome, {admin.fullName}! Manage Borana University clubs and
            events.
          </p>
        </section>

        <h2>Management Sections</h2>

        <section className={styles.cards}>
          <div className={styles.card}>
            <Users size={35} />
            <h3>Manage Clubs</h3>
            <p>Add, edit, and delete university clubs.</p>
            <Link to="/admin/clubs">Manage Clubs</Link>
          </div>

          <div className={styles.card}>
            <CalendarDays size={35} />
            <h3>Manage Events</h3>
            <p>Organize and manage university events.</p>
            <Link to="/admin/events">Manage Events</Link>
          </div>

          <div className={styles.card}>
            <Settings size={35} />
            <h3>System Management</h3>
            <p>Manage the university club system.</p>
            <Link to="/admin/clubs">Open Management</Link>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminDashboard;
