import { useAuth } from '../context/AuthContext';
import { LogOut, User } from 'lucide-react';

function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="header">
      <h1>Welcome Back{user?.email ? `, ${user.email.split('@')[0]}` : ''}</h1>
      
      {isAuthenticated && (
        <div className="header-actions">
          <div className="user-info">
            <User size={18} />
            <span>{user?.email}</span>
            {user?.isAdmin && <span className="badge admin">Admin</span>}
            {user?.isStudent && <span className="badge student">Student</span>}
          </div>
          <button className="logout-btn" onClick={logout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default Header;