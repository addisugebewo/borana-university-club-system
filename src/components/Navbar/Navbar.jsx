import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

import boranaLogo from "../../assets/boranaU-logo.png";
import { getCurrentUser } from "../../services/api";
import NotificationBell from "./NotificationBell.jsx";
import UserMenu from "./UserMenu.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import styles from "./Navbar.module.css";

const linkClass = ({ isActive }) => (isActive ? styles.activeLink : "");

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const { pathname } = useLocation();
  const closeMenu = () => setMenuOpen(false);

  // Check again on every page change, such as after login or logout
  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => active && setLoggedOut(!user))
      .catch(() => active && setLoggedOut(true));
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <header className={styles.navbar}>
      <div className={styles.navbarContainer}>
        <Link to="/" className={styles.navbarBrand} onClick={closeMenu}>
          <img
            src={boranaLogo}
            alt="Borana University Logo"
            className={styles.logo}
          />
          <div className={styles.brandText}>
            <h2>BORANA UNIVERSITY</h2>
            <span>Student Club &amp; Event Management</span>
          </div>
        </Link>

        <NotificationBell />
        <UserMenu />
        <ThemeToggle />

        <button
          className={styles.menuToggle}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>

        <nav className={`${styles.navLinks} ${menuOpen ? styles.active : ""}`}>
          <NavLink to="/" end onClick={closeMenu} className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/clubs" onClick={closeMenu} className={linkClass}>
            Clubs
          </NavLink>
          <NavLink to="/events" onClick={closeMenu} className={linkClass}>
            Events
          </NavLink>
          <NavLink
            to="/announcements"
            onClick={closeMenu}
            className={linkClass}
          >
            Announcements
          </NavLink>
          <NavLink to="/about" onClick={closeMenu} className={linkClass}>
            About
          </NavLink>

          {loggedOut && (
            <div className={styles.navAuth}>
              <Link to="/login" className={styles.loginBtn} onClick={closeMenu}>
                Login
              </Link>
              <Link
                to="/register"
                className={styles.registerBtn}
                onClick={closeMenu}
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
