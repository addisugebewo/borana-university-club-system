import styles from "./About.module.css";

function About() {
  return (
    <div className={styles.aboutPage}>
      <section className={styles.hero}>
        <span>ABOUT OUR SYSTEM</span>
        <h1>Connecting Students, Building Community</h1>
        <p>
          Welcome to the Borana University Student Club and Event Management
          System. Our platform helps students discover clubs, participate in
          university events, and connect with other students.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Our Purpose</h2>
        <p>
          The purpose of this system is to make student clubs and university
          events easier to discover and manage. It provides a central platform
          where students can explore communities and learn about university
          activities.
        </p>
      </section>

      <section className={styles.section}>
        <h2>What Our System Offers</h2>

        <div className={styles.cards}>
          <div className={styles.card}>
            <h3>Student Clubs</h3>
            <p>
              Discover different student clubs and find communities that match
              your interests.
            </p>
          </div>

          <div className={styles.card}>
            <h3>University Events</h3>
            <p>
              Explore workshops, competitions, celebrations, and other
              university activities.
            </p>
          </div>

          <div className={styles.card}>
            <h3>Easy Management</h3>
            <p>
              Administrators can add, update, and manage clubs and university
              events.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Our Mission</h2>
        <p>
          Our mission is to encourage student participation, teamwork,
          leadership, and collaboration through university clubs and events.
        </p>
      </section>
    </div>
  );
}

export default About;
