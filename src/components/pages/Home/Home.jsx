import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Users,
  GraduationCap,
  Sparkles,
  Activity,
} from "lucide-react";

import styles from "./Home.module.css";

function Home() {
  const [statistics, setStatistics] = useState({
    totalClubs: 0,
    upcomingEvents: 0,
    totalMembers: 0,
    studentActivities: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch real university statistics from PHP and MySQL.
  useEffect(() => {
    async function fetchStatistics() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://localhost/borana-api/api/stats.php",
        );

        if (!response.ok) {
          throw new Error("Unable to connect to the statistics API.");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message || "Unable to retrieve statistics.");
        }

        setStatistics(result.data);
      } catch (error) {
        console.error("Unable to load statistics:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchStatistics();
  }, []);

  return (
    <main>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <GraduationCap size={18} />
              <span>Welcome to Borana University</span>
            </div>

            <h1>
              Discover Your Community.
              <span> Make an Impact.</span>
            </h1>

            <p>
              Connect with student clubs, discover exciting university events,
              develop your skills, and become an active part of the Borana
              University community.
            </p>

            <div className={styles.heroButtons}>
              <Link to="/clubs" className={styles.primaryButton}>
                Explore Clubs
                <ArrowRight size={19} />
              </Link>

              <Link to="/events" className={styles.secondaryButton}>
                <CalendarDays size={19} />
                Discover Events
              </Link>
            </div>

            <div className={styles.heroInfo}>
              <div className={styles.infoItem}>
                <Users size={21} />
                <span>Student Community</span>
              </div>

              <div className={styles.infoItem}>
                <CalendarDays size={21} />
                <span>University Events</span>
              </div>

              <div className={styles.infoItem}>
                <Sparkles size={21} />
                <span>Student Activities</span>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className={styles.heroVisual}>
            <div className={styles.visualDecoration}></div>

            <div className={`${styles.visualCard} ${styles.clubCard}`}>
              <div className={styles.cardIcon}>
                <Users size={30} />
              </div>

              <div className={styles.cardContent}>
                <span className={styles.cardLabel}>CONNECT AND GROW</span>

                <h2>Student Clubs</h2>

                <p>
                  Discover communities, share ideas, and develop your leadership
                  skills.
                </p>

                <Link to="/clubs" className={styles.cardLink}>
                  Explore Clubs <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div className={`${styles.visualCard} ${styles.eventCard}`}>
              <div className={styles.cardIcon}>
                <CalendarDays size={30} />
              </div>

              <div className={styles.cardContent}>
                <span className={styles.cardLabel}>LEARN AND PARTICIPATE</span>

                <h2>University Events</h2>

                <p>
                  Find workshops, competitions, and activities happening at your
                  university.
                </p>

                <Link to="/events" className={styles.cardLink}>
                  Explore Events <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* University Statistics */}
      <section className={styles.statistics}>
        <div className={styles.statisticsContainer}>
          <div className={styles.statisticsHeading}>
            <span>OUR UNIVERSITY COMMUNITY</span>

            <h2>Borana University at a Glance</h2>

            <p>
              Discover the clubs, events, and activities that make our
              university community active.
            </p>
          </div>

          {loading ? (
            <p>Loading university statistics...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <div className={styles.statisticsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <Users size={28} />
                </div>

                <h3>{statistics.totalClubs}</h3>
                <p>Registered Clubs</p>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <CalendarDays size={28} />
                </div>

                <h3>{statistics.upcomingEvents}</h3>
                <p>Upcoming Events</p>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <GraduationCap size={28} />
                </div>

                <h3>{statistics.totalMembers}</h3>
                <p>Club Members</p>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>
                  <Activity size={28} />
                </div>

                <h3>{statistics.studentActivities}</h3>
                <p>Student Activities</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default Home;
