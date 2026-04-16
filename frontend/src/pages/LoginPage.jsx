import { useAuth } from '../context/AuthContext';
import { getLoginUrl, getSignupUrl } from '../config/cognito';
import '../styles/Login.css';

function LoginPage() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-container">
          <div className="loading-spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  const handleSignup = () => {
    window.location.href = getSignupUrl();
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <h1>🎓 AI-Powered LMS</h1>
          <p>Learn smarter with AI-powered education</p>
        </div>

        <div className="login-content">
          <h2>Welcome Back!</h2>
          <p>Sign in to continue your learning journey</p>

          <div className="login-buttons">
            <button className="btn-login" onClick={handleLogin}>
              Sign In
            </button>
            <button className="btn-signup" onClick={handleSignup}>
              Create Account
            </button>
          </div>

          <div className="login-features">
            <div className="feature">
              <span className="feature-icon">📚</span>
              <span>Access all courses</span>
            </div>
            <div className="feature">
              <span className="feature-icon">🤖</span>
              <span>AI learning assistant</span>
            </div>
            <div className="feature">
              <span className="feature-icon">📊</span>
              <span>Track your progress</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
