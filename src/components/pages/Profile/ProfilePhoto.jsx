import { useState } from "react";
import { CircleUser } from "lucide-react";
import { API_URL } from "../../../services/api";
import styles from "./Profile.module.css";

const URL = `${API_URL}/profile-photo.php`;

export default function ProfilePhoto() {
  const [version, setVersion] = useState(Date.now()); // reloads the image
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setMessage("Choose an image of 2 MB or less.");
      return;
    }

    const body = new FormData();
    body.append("photo", file);
    try {
      const response = await fetch(URL, {
        method: "POST",
        credentials: "include",
        body,
      });
      const result = await response.json();
      setMessage(result.message);
      if (result.success) {
        setMissing(false);
        setVersion(Date.now());
      }
    } catch {
      setMessage("Unable to upload the photo.");
    }
  }

  return (
    <section className={styles.card}>
      <h2>Profile Photo</h2>
      {missing ? (
        <CircleUser size={120} />
      ) : (
        <img
          src={`${URL}?v=${version}`}
          alt="Your profile"
          className={styles.photo}
          crossOrigin="use-credentials"
          onError={() => setMissing(true)}
        />
      )}
      <label className={styles.field}>
        Choose a new photo (JPG, PNG or WEBP, up to 2 MB)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={upload}
        />
      </label>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
