import { useEffect, useState } from "react";
import PasswordInput from "../../common/PasswordInput.jsx";
import { API_URL } from "../../../services/api";
import ProfilePhoto from "./ProfilePhoto.jsx";
import styles from "./Profile.module.css";

async function request(options = {}) {
  const response = await fetch(`${API_URL}/profile.php`, {
    credentials: "include",
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }
  return result;
}

const post = (body) =>
  request({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const EMPTY = { currentPassword: "", newPassword: "", confirm: "" };

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [emailPassword, setEmailPassword] = useState("");
  const [passwords, setPasswords] = useState(EMPTY);
  const [message, setMessage] = useState("");

  useEffect(() => {
    request()
      .then((r) => setProfile(r.data))
      .catch((e) => setMessage(e.message));
  }, []);

  async function send(body, done) {
    setMessage("");
    try {
      const result = await post(body);
      setMessage(result.message);
      done();
    } catch (e) {
      setMessage(e.message);
    }
  }

  const saveDetails = (e) => {
    e.preventDefault();
    send(
      {
        action: "details",
        fullName: profile.full_name,
        email: profile.email,
        currentPassword: emailPassword,
      },
      () => setEmailPassword(""),
    );
  };

  const savePassword = (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      setMessage("New passwords do not match.");
      return;
    }
    send({ action: "password", ...passwords }, () => setPasswords(EMPTY));
  };

  const passwordField = (label, value, onChange, autoComplete) => (
    <label className={styles.field}>
      {label}
      <span className={styles.password}>
        <PasswordInput
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
        />
      </span>
    </label>
  );

  return (
    <main className={styles.page}>
      <h1>My Profile</h1>
      {message && (
        <p role="status" className={styles.message}>
          {message}
        </p>
      )}

      {profile && (
        <>
          <ProfilePhoto />

          <form className={styles.card} onSubmit={saveDetails}>
            <h2>My Details</h2>
            <p>
              Student ID: <strong>{profile.student_id}</strong>
            </p>
            <label className={styles.field}>
              Full Name
              <input
                value={profile.full_name}
                onChange={(e) =>
                  setProfile({ ...profile, full_name: e.target.value })
                }
                required
              />
            </label>
            <label className={styles.field}>
              Email
              <input
                type="email"
                value={profile.email}
                onChange={(e) =>
                  setProfile({ ...profile, email: e.target.value })
                }
                required
              />
            </label>
            {passwordField(
              "Current password (only to change email)",
              emailPassword,
              setEmailPassword,
              "current-password",
            )}
            <button className={styles.button}>Save Details</button>
          </form>

          <form className={styles.card} onSubmit={savePassword}>
            <h2>Change Password</h2>
            {passwordField(
              "Current password",
              passwords.currentPassword,
              (v) => setPasswords({ ...passwords, currentPassword: v }),
              "current-password",
            )}
            {passwordField(
              "New password",
              passwords.newPassword,
              (v) => setPasswords({ ...passwords, newPassword: v }),
              "new-password",
            )}
            {passwordField(
              "Confirm new password",
              passwords.confirm,
              (v) => setPasswords({ ...passwords, confirm: v }),
              "new-password",
            )}
            <button className={styles.button}>Change Password</button>
          </form>
        </>
      )}
    </main>
  );
}
