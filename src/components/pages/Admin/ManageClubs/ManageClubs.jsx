import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Edit, Trash2, X } from "lucide-react";

import styles from "./ManageClubs.module.css";

const API_URL = "http://localhost/borana-api/api";

function ManageClubs() {
  const navigate = useNavigate();

  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    president: "",
    members: 0,
  });

  // Verify administrator and load clubs
  useEffect(() => {
    const initializePage = async () => {
      try {
        const response = await fetch(`${API_URL}/check-session.php`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.loggedIn) {
          navigate("/login", { replace: true });
          return;
        }

        if (result.student.role !== "admin") {
          navigate("/student-dashboard", { replace: true });
          return;
        }

        await fetchClubs();
      } catch (error) {
        console.error(error);
        setMessage("Unable to load administrator information.");
      } finally {
        setLoading(false);
      }
    };

    initializePage();
  }, [navigate]);

  // Fetch all clubs
  const fetchClubs = async () => {
    try {
      const response = await fetch(`${API_URL}/admin-clubs.php`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load clubs.");
      }

      setClubs(result.clubs);
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Open add form
  const handleAdd = () => {
    setEditingId(null);

    setFormData({
      name: "",
      category: "",
      description: "",
      president: "",
      members: 0,
    });

    setShowForm(true);
    setMessage("");
  };

  // Open edit form
  const handleEdit = (club) => {
    setEditingId(club.id);

    setFormData({
      name: club.name,
      category: club.category,
      description: club.description,
      president: club.president || "",
      members: club.members,
    });

    setShowForm(true);
    setMessage("");
  };

  // Add or update club
  const handleSubmit = async (e) => {
    e.preventDefault();

    const method = editingId ? "PUT" : "POST";

    const data = editingId ? { ...formData, id: editingId } : formData;

    try {
      const response = await fetch(`${API_URL}/admin-clubs.php`, {
        method,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Operation failed.");
      }

      setMessage(result.message);

      setShowForm(false);
      setEditingId(null);

      await fetchClubs();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Delete club
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this club?",
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/admin-clubs.php?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Delete failed.");
      }

      setMessage(result.message);

      await fetchClubs();
    } catch (error) {
      setMessage(error.message);
    }
  };

  if (loading) {
    return <h2>Loading clubs...</h2>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h1>Manage Clubs</h1>
            <p>Add, update, and manage university clubs.</p>
          </div>

          <button onClick={handleAdd} className={styles.addButton}>
            <Plus size={20} />
            Add New Club
          </button>
        </div>

        {message && <div className={styles.message}>{message}</div>}

        {showForm && (
          <section className={styles.formSection}>
            <div className={styles.formHeader}>
              <h2>{editingId ? "Edit Club" : "Add New Club"}</h2>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={styles.closeButton}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Club Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <label>Category</label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
              />

              <label>President</label>
              <input
                type="text"
                name="president"
                value={formData.president}
                onChange={handleChange}
              />

              <label>Number of Members</label>
              <input
                type="number"
                name="members"
                min="0"
                value={formData.members}
                onChange={handleChange}
                required
              />

              <button type="submit" className={styles.saveButton}>
                {editingId ? "Update Club" : "Save Club"}
              </button>
            </form>
          </section>
        )}

        <section className={styles.clubSection}>
          <h2>University Clubs ({clubs.length})</h2>

          {clubs.length === 0 ? (
            <p>No clubs found.</p>
          ) : (
            <div className={styles.tableWrapper}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Club Name</th>
                    <th>Category</th>
                    <th>President</th>
                    <th>Members</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {clubs.map((club) => (
                    <tr key={club.id}>
                      <td>{club.id}</td>
                      <td>{club.name}</td>
                      <td>{club.category}</td>
                      <td>{club.president || "Not assigned"}</td>
                      <td>{club.members}</td>

                      <td>
                        <div className={styles.actions}>
                          <button
                            onClick={() => handleEdit(club)}
                            className={styles.editButton}
                          >
                            <Edit size={16} />
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(club.id)}
                            className={styles.deleteButton}
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ManageClubs;
