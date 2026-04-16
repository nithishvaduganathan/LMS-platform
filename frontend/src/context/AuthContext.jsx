import { createContext, useContext, useState, useEffect } from 'react';
import { isAuthenticated, getUserFromToken, login, logout, getToken } from '../config/cognito';

// Create Auth Context
const AuthContext = createContext(null);

// Fetch current user from backend without triggering redirect on 401
async function fetchBackendUser() {
  const token = localStorage.getItem('id_token');
  if (!token) return null;
  
  try {
    const response = await fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.warn('Backend user fetch failed:', response.status);
      return null;
    }
    
    return await response.json();
  } catch (err) {
    console.warn('Could not fetch user from backend:', err.message);
    return null;
  }
}

// Auth Provider Component
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check authentication status on mount
    checkAuth();
  }, []);

  const checkAuth = async () => {
    if (isAuthenticated()) {
      const userData = getUserFromToken();
      
      // Debug: Log token groups
      console.log('Token user data:', userData);
      console.log('Groups in token:', userData?.groups);
      
      // Try to get backend user role (without redirect on failure)
      const backendUser = await fetchBackendUser();
      console.log('Backend user data:', backendUser);
      
      if (backendUser) {
        // Combine token data with backend role
        setUser({
          ...userData,
          role: backendUser.role,
          // User is admin if in Admin_auth group OR has admin role in database
          isAdmin: userData?.isAdmin || backendUser.role === 'admin',
          isStudent: userData?.isStudent || backendUser.role === 'student',
        });
      } else {
        // Fall back to token data only
        setUser(userData);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  };

  const handleLogin = () => {
    login();
  };

  const handleLogout = () => {
    logout();
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.isAdmin || false,
    isStudent: user?.isStudent || false,
    login: handleLogin,
    logout: handleLogout,
    refreshAuth: checkAuth,
    token: getToken(),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
