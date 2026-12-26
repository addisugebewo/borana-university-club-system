import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell } from "lucide-react";
import { API_URL } from "../../services/api";
import styles from "./NotificationBell.module.css";

export default function NotificationBell() {
  const [unread, setUnread] = useState(null); // null = not logged in
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(`${API_URL}/notifications.php`, {
          credentials: "include",
        });
        const result = await response.json();
        if (!active) return;
        setUnread(
          response.ok && result.success
            ? result.data.filter((n) => !Number(n.is_read)).length
            : null,
        );
      } catch {
        if (active) setUnread(null);
      }
    }

    load();
    const timer = setInterval(load, 30000); // check every 30 seconds
    window.addEventListener("notifications-changed", load);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("notifications-changed", load);
    };
  }, [pathname]);

  if (unread === null) return null;

  return (
    <Link
      to="/notifications"
      className={styles.bell}
      aria-label={`Notifications, ${unread} unread`}
    >
      <Bell size={22} />
      {unread > 0 && <span className={styles.badge}>{unread}</span>}
    </Link>
  );
}
