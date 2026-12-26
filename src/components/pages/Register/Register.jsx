import { useState } from "react";
import { Link } from "react-router-dom";
import { User, Mail, Lock, GraduationCap } from "lucide-react";
import PasswordInput from "../../common/PasswordInput.jsx";
import { API_URL } from "../../../services/api";
import styles from "./Register.module.css";

const EMPTY = {
  fullName: "",
  studentId: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const FIELDS = [
  ["fullName", "Full Name", User, "Enter your full name", "name"],
  ["studentId", "Student ID", GraduationCap, "Enter your student ID", "off"],
  ["email", "Email Address", Mail, "Enter your email", "email"],
  ["password", "Password", Lock, "Create a password", "new-password"],
  [
    "confirmPassword",
    "Confirm Password",
    Lock,
    "Confirm your password",
    "new-password",
  ],
];

// Same rules as register.php
function validate(data) {
  const errors = {};
  if (!/^[\p{L}\p{M} .'’-]{3,100}$/u.test(data.fullName.trim())) {
    errors.fullName = "Use 3 to 100 letters; spaces, ' and - are allowed.";
  }
  if (!/^[A-Za-z0-9/-]{2,50}$/.test(data.studentId.trim())) {
    errors.studentId = "Use letters, numbers, / or - only.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  const size = new TextEncoder().encode(data.password).length;
  if (
    size < 8 ||
    size > 72 ||
    !/[A-Za-z]/.test(data.password) ||
    !/\d/.test(data.password)
  ) {
    errors.password = "Use 8 to 72 characters with a letter and a number.";
  }
  if (data.password !== data.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

function Register() {
  const [formData, setFormData] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const found = validate(formData);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const { confirmPassword, ...body } = formData;
      const response = await fetch(`${API_URL}/register.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Registration failed.");
      }
      setSuccess(result.message);
      setFormData(EMPTY);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.registerPage}>
      <div className={styles.registerCard}>
        <div className={styles.registerIcon}>
          <GraduationCap size={35} />
        </div>
        <h1>Create Your Account</h1>
        <p className={styles.subtitle}>
          Join the Borana University student community.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {FIELDS.map(([name, label, Icon, placeholder, autoComplete]) => {
            const props = {
              id: name,
              name,
              placeholder,
              autoComplete,
              value: formData[name],
              onChange: handleChange,
              "aria-invalid": Boolean(errors[name]),
            };
            return (
              <div className={styles.inputGroup} key={name}>
                <label htmlFor={name}>{label}</label>
                <div className={styles.inputWrapper}>
                  <Icon size={19} />
                  {name.toLowerCase().includes("password") ? (
                    <PasswordInput {...props} />
                  ) : (
                    <input
                      type={name === "email" ? "email" : "text"}
                      {...props}
                    />
                  )}
                </div>
                {errors[name] && <p className={styles.error}>{errors[name]}</p>}
              </div>
            );
          })}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className={styles.success} role="status">
              {success}
            </p>
          )}

          <button
            type="submit"
            className={styles.registerButton}
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className={styles.loginText}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </main>
  );
}

export default Register;
