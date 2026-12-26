import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CircleUser } from "lucide-react";
import { API_URL, getCurrentUser } from "../../services/api";
import styles from "./UserMenu.module.css";

const LINKS = {
  student: [["/student-dashboard", "My Dashboard"]],
  admin: [
    ["/admin", "Admin Dashboard"],
    ["/admin/clubs", "Manage Clubs"],
    ["/admin/events", "Manage Events"],
    ["/admin/presidents", "Club Presidents"],
    ["/admin/users", "Manage Users"],
    ["/admin/activity", "Activity Log"],
    ["/admin/announcements", "Manage Announcements"],
    ["/staff", "Staff Dashboard"],
    ["/admin/approvals", "Event Approvals"],
    ["/admin/reports", "Reports"],
    ["/applications", "Applications"],
  ],
  student_affairs: [
    ["/admin/announcements", "Manage Announcements"],
    ["/staff", "Staff Dashboard"],
    ["/admin/approvals", "Event Approvals"],
    ["/admin/reports", "Reports"],
    ["/applications", "Applications"],
  ],
};

export default function UserMenu() {
  const [links, setLinks] = useState(null); // null = not logged in
  const [version, setVersion] = useState(Date.now());
  const [noPhoto, setNoPhoto] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Reload the picture after an upload or page change
  useEffect(() => {
    const refresh = () => {
      setNoPhoto(false);
      setVersion(Date.now());
    };
    refresh();
    window.addEventListener("photo-changed", refresh);
    return () => window.removeEventListener("photo-changed", refresh);
  }, [pathname]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const user = await getCurrentUser();
        if (!user) {
          if (active) setLinks(null);
          return;
        }
        const list = [...(LINKS[user.role] || [])];
        if (user.role === "student") {
          const response = await fetch(`${API_URL}/memberships.php`, {
            credentials: "include",
          });
          if (response.ok) list.push(["/president", "President Dashboard"], ["/applications", "Applications"]);
        }
        list.push(["/profile", "My Profile"]);
        if (active) setLinks(list);
      } catch {
        if (active) setLinks(null);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [pathname]);

  async function logout() {
    try {
      const response = await fetch(`${API_URL}/logout.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      sessionStorage.removeItem("student");
      setLinks(null);
      navigate("/login");
    } catch {
      window.alert("Unable to log out. Please try again.");
    }
  }

  if (!links) return null;

  return (
    <details className={styles.menu} key={pathname}>
      <summary aria-label="My account">
        {noPhoto ? (
          <CircleUser size={24} />
        ) : (
          <img
            key={version}
            src={`${API_URL}/profile-photo.php?v=${version}`}
            alt=""
            className={styles.avatar}
            crossOrigin="use-credentials"
            onError={() => setNoPhoto(true)}
          />
        )}
      </summary>
      <div className={styles.list}>
        {links.map(([to, label]) => (
          <Link key={to} to={to}>
            {label}
          </Link>
        ))}
        <button type="button" onClick={logout}>
          Logout
        </button>
      </div>
    </details>
  );
}
