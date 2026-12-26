import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getCurrentUser } from "../../services/api";

export default function ProtectedRoute({ roles }) {
  const [state, setState] = useState({ loading: true, user: null, error: "" });

  useEffect(() => {
    getCurrentUser()
      .then((user) => setState({ loading: false, user, error: "" }))
      .catch((err) =>
        setState({ loading: false, user: null, error: err.message }),
      );
  }, []);

  if (state.loading) return <p>Loading...</p>;
  if (state.error) return <p role="alert">{state.error}</p>;
  if (!state.user) return <Navigate to="/login" replace />;
  if (!roles.includes(state.user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
}
