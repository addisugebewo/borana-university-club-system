import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  GraduationCap,
  Mail,
  LogOut,
  Users,
  CalendarDays,
  MapPin,
  Clock,
} from "lucide-react";

import styles from "./StudentDashboard.module.css";

function StudentDashboard() {
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activityError, setActivityError] = useState("");

  // Check the PHP session and retrieve student activities.
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        // Step 1: Verify student session.
        const sessionResponse = await fetch(
          "http://localhost/borana-api/api/check-session.php",
          {
            method: "GET",
            credentials: "include",
          },
        );

        const sessionResult = await sessionResponse.json();

        if (!sessionResponse.ok || !sessionResult.loggedIn) {
          sessionStorage.removeItem("student");
          navigate("/login", { replace: true });
          return;
        }

        setStudent(sessionResult.student);

        sessionStorage.setItem(
          "student",
          JSON.stringify(sessionResult.student),
        );

        // Step 2: Retrieve the student's activities.
        const activitiesResponse = await fetch(
          "http://localhost/borana-api/api/my-activities.php",
          {
            method: "GET",
            credentials: "include",
          },
        );

        const activitiesResult = await activitiesResponse.json();

        if (!activitiesResponse.ok || !activitiesResult.success) {
          throw new Error(
            activitiesResult.message || "Unable to load your activities.",
          );
        }

        setClubs(activitiesResult.clubs || []);
        setEvents(activitiesResult.events || []);
      } catch (error) {
        console.error("Dashboard loading error:", error);
        setActivityError(error.message);
      } finally {
        setLoading(false);
        setActivitiesLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  // Handle logout.
  const handleLogout = async () => {
    try {
      await fetch("http://localhost/borana-api/api/logout.php", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      sessionStorage.removeItem("student");
      navigate("/login", { replace: true });
    }
  };

  // Format event date.
  const formatDate = (eventDate) => {
    if (!eventDate) return "Date unavailable";

    return new Date(eventDate.replace(" ", "T")).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Format event time.
  const formatTime = (eventDate) => {
    if (!eventDate) return "";

    return new Date(eventDate.replace(" ", "T")).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  if (loading) {
    return (
      <main className={styles.dashboard}>
        <div className={styles.container}>
          <h2>Verifying your student account...</h2>
        </div>
      </main>
    );
  }

  if (!student) {
    return null;
  }

  return (
    <main className={styles.dashboard}>
      <div className={styles.container}>
        {/* Welcome section */}
        <section className={styles.welcomeSection}>
          <h1>Welcome, {student.fullName}!</h1>

          <p>
            Welcome to your Borana University student dashboard. Explore clubs
            and discover upcoming events.
          </p>
        </section>

        {/* Student information */}
        <h2 className={styles.sectionTitle}>My Student Information</h2>

        <section className={styles.studentInfo}>
          <div className={styles.infoCard}>
            <span>
              <User size={16} /> Full Name
            </span>
            <h3>{student.fullName}</h3>
          </div>

          <div className={styles.infoCard}>
            <span>
              <GraduationCap size={16} /> Student ID
            </span>
            <h3>{student.studentId || "Not available"}</h3>
          </div>

          <div className={styles.infoCard}>
            <span>
              <Mail size={16} /> Email Address
            </span>
            <h3>{student.email}</h3>
          </div>
        </section>

        {/* My joined clubs */}
        <h2 className={styles.sectionTitle}>
          <Users size={22} /> My Joined Clubs ({clubs.length})
        </h2>

        {activitiesLoading ? (
          <p>Loading your clubs...</p>
        ) : activityError ? (
          <p>{activityError}</p>
        ) : clubs.length > 0 ? (
          <section className={styles.activitiesGrid}>
            {clubs.map((club) => (
              <div className={styles.activityCard} key={club.id}>
                <h3>{club.name}</h3>

                <span className={styles.activityCategory}>{club.category}</span>

                <p>{club.description}</p>

                <p>
                  <strong>President:</strong>{" "}
                  {club.president || "Not available"}
                </p>
              </div>
            ))}
          </section>
        ) : (
          <div className={styles.emptyActivities}>
            <p>You have not joined any clubs yet.</p>

            <Link to="/clubs" className={styles.actionButton}>
              Explore Clubs
            </Link>
          </div>
        )}

        {/* My registered events */}
        <h2 className={styles.sectionTitle}>
          <CalendarDays size={22} /> My Registered Events ({events.length})
        </h2>

        {activitiesLoading ? (
          <p>Loading your events...</p>
        ) : activityError ? (
          <p>{activityError}</p>
        ) : events.length > 0 ? (
          <section className={styles.activitiesGrid}>
            {events.map((event) => (
              <div className={styles.activityCard} key={event.id}>
                <h3>{event.title}</h3>

                <span className={styles.activityCategory}>
                  {event.category}
                </span>

                <p>{event.description}</p>

                <div className={styles.activityDetails}>
                  <span>
                    <CalendarDays size={16} />
                    {formatDate(event.event_date)}
                  </span>

                  <span>
                    <Clock size={16} />
                    {formatTime(event.event_date)}
                  </span>

                  <span>
                    <MapPin size={16} />
                    {event.location}
                  </span>
                </div>
              </div>
            ))}
          </section>
        ) : (
          <div className={styles.emptyActivities}>
            <p>You have not registered for any events yet.</p>

            <Link to="/events" className={styles.actionButton}>
              Explore Events
            </Link>
          </div>
        )}

        {/* Explore university */}
        <h2 className={styles.sectionTitle}>Explore University</h2>

        <section className={styles.actionsGrid}>
          <div className={styles.actionCard}>
            <h3>Explore Student Clubs</h3>

            <p>
              Discover university clubs and find communities that match your
              interests.
            </p>

            <Link to="/clubs" className={styles.actionButton}>
              Explore Clubs
            </Link>
          </div>

          <div className={styles.actionCard}>
            <h3>Discover University Events</h3>

            <p>
              Find upcoming workshops, competitions, and university activities.
            </p>

            <Link to="/events" className={styles.actionButton}>
              Explore Events
            </Link>
          </div>
        </section>

        {/* Logout */}
        <button className={styles.logoutButton} onClick={handleLogout}>
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </main>
  );
}

export default StudentDashboard;
