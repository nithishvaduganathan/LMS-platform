import logo from "../assets/sparktales-logo.png";
import logo1 from "../assets/photo.jpeg";

import {
  LayoutDashboard,
  BookOpen,
  BarChart3,
  Settings,
  Bot,
  Shield,
  Users
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.groups?.includes('Admin_auth');

  return (
    <div className="sidebar">
      <div className="sidebar-top">

        <div className="logo-row">
          <div className="logo-bg">
            <img className="logo" src={logo} alt="logo" />
          </div>
          <span className="brand-name">SPARKTALES</span>
        </div>

        <div className="menu-item" onClick={() => navigate("/")}>
          <LayoutDashboard />
          <span>Dashboard</span>
        </div>

        <div className="menu-item" onClick={() => navigate("/my-courses")}>
          <BookOpen />
          <span>My Courses</span>
        </div>

        <div className="menu-item" onClick={() => navigate("/chat")}>
          <Bot />
          <span>AI Assistant</span>
        </div>


        {/* Admin Menu Items */}
        {isAdmin && (
          <>
            <div className="menu-divider"></div>
            <div className="menu-label">Admin</div>
            <div className="menu-item" onClick={() => navigate("/admin")}>
              <Shield />
              <span>Admin Panel</span>
            </div>
            <div className="menu-item" onClick={() => navigate("/admin/users")}>
              <Users />
              <span>User Management</span>
            </div>
          </>
        )}
      </div>

      
    </div>
  );
}

export default Sidebar;
