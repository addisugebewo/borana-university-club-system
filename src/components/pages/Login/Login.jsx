import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, GraduationCap } from "lucide-react";
import PasswordInput from "../../common/PasswordInput.jsx";
import { API_URL } from "../../../services/api";
import styles from "./Login.module.css";

const HOME = {
  student: "/student-dashboard",
  admin: "/admin",
  student_affairs: "/staff",
};

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const email = formData.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!formData.password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/login.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: formData.password }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Login failed.");
      }
      sessionStorage.setItem("student", JSON.stringify(result.data));
      navigate(HOME[result.data.role] || "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        <div className={styles.loginIcon}>
          <GraduationCap size={35} />
        </div>
        <h1>Welcome Back</h1>
        <p>Login to your Borana University account.</p>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="email">Email Address</label>
          <div className={styles.inputWrapper}>
            <Mail size={19} />
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <label htmlFor="password">Password</label>
          <div className={styles.inputWrapper}>
            <Lock size={19} />
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
            />
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className={styles.footerText}>
          Don't have an account? <Link to="/register">Create Account</Link>
        </div>
      </div>
    </main>
  );
}

export default Login;
