import { useEffect, useState } from "react";
import { API_URL } from "../../../../services/api";
import styles from "./ManageUsers.module.css";

async function request(options = {}) {
  const response = await fetch(`${API_URL}/admin-users.php`, {
    credentials: "include",
    ...options,
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }
  return result;
}

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const load = () =>
    request()
      .then((r) => setUsers(r.users))
      .catch((e) => setMessage(e.message));

  useEffect(() => {
    load();
  }, []);

  async function change(user, body, question) {
    if (!window.confirm(`${question} for ${user.full_name}?`)) return;
    try {
      const result = await request({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: Number(user.id), ...body }),
      });
      setMessage(`${user.full_name}: ${result.message}`);
      load();
    } catch (e) {
      setMessage(e.message);
    }
  }

  const term = search.toLowerCase();
  const shown = users.filter((u) =>
    `${u.full_name} ${u.student_id} ${u.email}`.toLowerCase().includes(term),
  );

  return (
    <main className={styles.page}>
      <h1>Manage Users</h1>
      <input
        className={styles.search}
        placeholder="Search by name, student ID or email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {message && (
        <p role="status" className={styles.message}>
          {message}
        </p>
      )}

      <div className={styles.scroll}>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Student ID</th>
              <th>Email</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => {
              const active = Number(u.is_active) === 1;
              return (
                <tr key={u.id}>
                  <td>
                    {u.full_name}
                    {!active && " (deactivated)"}
                  </td>
                  <td>{u.student_id}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      disabled={!active}
                      onChange={(e) =>
                        change(
                          u,
                          { action: "role", role: e.target.value },
                          "Change the role",
                        )
                      }
                    >
                      <option value="student">Student</option>
                      <option value="student_affairs">Student Affairs</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() =>
                        change(u, { action: "reset" }, "Reset the password")
                      }
                    >
                      Reset password
                    </button>{" "}
                    <button
                      type="button"
                      className={active ? styles.danger : ""}
                      onClick={() =>
                        change(
                          u,
                          { action: active ? "deactivate" : "activate" },
                          active
                            ? "Deactivate the account"
                            : "Activate the account",
                        )
                      }
                    >
                      {active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
