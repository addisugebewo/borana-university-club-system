import { Routes, Route } from "react-router-dom";
import "./App.css";
import PublicLayout from "./components/Layouts/PublicLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import Home from "./components/pages/Home/Home.jsx";
import Clubs from "./components/pages/Clubs/Clubs.jsx";
import Events from "./components/pages/Events/Events.jsx";
import About from "./components/pages/About/About.jsx";
import Announcements from "./components/pages/Announcements/Announcements.jsx";
import Login from "./components/pages/Login/Login.jsx";
import Register from "./components/pages/Register/Register.jsx";
import StudentDashboard from "./components/pages/StudentDashboard/StudentDashboard.jsx";
import PresidentDashboard from "./components/pages/PresidentDashboard/PresidentDashboard.jsx";
import ReviewApplications from "./components/pages/ReviewApplications/ReviewApplications.jsx";
import Notifications from "./components/pages/Notifications/Notifications.jsx";
import Profile from "./components/pages/Profile/Profile.jsx";
import ProposeEvent from "./components/pages/PresidentDashboard/ProposeEvent.jsx";
import AdminDashboard from "./components/pages/Admin/AdminDashboard/AdminDashboard.jsx";
import ManageClubs from "./components/pages/Admin/ManageClubs/ManageClubs.jsx";
import ManageEvents from "./components/pages/Admin/ManageEvents/ManageEvents.jsx";
import AssignPresidents from "./components/pages/Admin/AssignPresidents/AssignPresidents.jsx";
import ManageUsers from "./components/pages/Admin/ManageUsers/ManageUsers.jsx";
import ManageAnnouncements from "./components/pages/Admin/ManageAnnouncements/ManageAnnouncements.jsx";
import Reports from "./components/pages/Admin/Reports/Reports.jsx";
import EventApprovals from "./components/pages/Admin/EventApprovals/EventApprovals.jsx";
import ActivityLog from "./components/pages/Admin/ActivityLog/ActivityLog.jsx";
import StaffDashboard from "./components/pages/Admin/StaffDashboard/StaffDashboard.jsx";
import AiAssistant from "./components/AiAssistant/AiAssistant.jsx";

const group = (name, roles) => <ProtectedRoute key={name} roles={roles} />;
const page = (path, Component) => (
  <Route key={path} path={path} element={<Component />} />
);

function App() {
  return (
    <PublicLayout>
      <Routes>
        \
        <Route path="*" element={<h1>404 Not Found</h1>} />
        {page("/", Home)}
        {page("/clubs", Clubs)}
        {page("/events", Events)}
        {page("/about", About)}
        {page("/announcements", Announcements)}
        {page("/login", Login)}
        {page("/register", Register)}
        <Route element={group("student", ["student"])}>
          {page("/student-dashboard", StudentDashboard)}
          {page("/president", PresidentDashboard)}
          {page("/president/events", ProposeEvent)}
        </Route>
        <Route element={group("admin", ["admin"])}>
          {page("/admin", AdminDashboard)}
          {page("/admin/clubs", ManageClubs)}
          {page("/admin/events", ManageEvents)}
          {page("/admin/presidents", AssignPresidents)}
          {page("/admin/users", ManageUsers)}
          {page("/admin/activity", ActivityLog)}
        </Route>
        <Route element={group("staff", ["admin", "student_affairs"])}>
          {page("/staff", StaffDashboard)}
          {page("/admin/announcements", ManageAnnouncements)}
          {page("/admin/reports", Reports)}
          {page("/admin/approvals", EventApprovals)}
        </Route>
        <Route element={group("all", ["student", "admin", "student_affairs"])}>
          {page("/applications", ReviewApplications)}
          {page("/notifications", Notifications)}
          {page("/profile", Profile)}
        </Route>
      </Routes>

      {/* Outside <Routes> so it floats on every page */}
      <AiAssistant />
    </PublicLayout>
  );
}

export default App;
