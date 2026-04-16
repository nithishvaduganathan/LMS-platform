import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      // 1️⃣ Read tokens from URL hash
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.substring(1));
      
      const idToken = params.get("id_token");
      const accessToken = params.get("access_token");

      if (!idToken) {
        setError("No token received from Cognito");
        return;
      }

      // 2️⃣ Store tokens
      localStorage.setItem("id_token", idToken);
      if (accessToken) {
        localStorage.setItem("access_token", accessToken);
      }

      // 3️⃣ Decode JWT to get user info
      const payload = JSON.parse(atob(idToken.split(".")[1]));
      console.log("Token payload:", payload);

      const groups = payload["cognito:groups"] || [];

      // 4️⃣ Clear URL hash for security
      window.history.replaceState(null, '', window.location.pathname);

      // 5️⃣ Redirect based on user group
      if (groups.includes("Admin_auth")) {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }

    } catch (err) {
      console.error("Auth callback error:", err);
      setError("Failed to process login. Please try again.");
    }
  }, [navigate]);

  if (error) {
    return (
      <div className="auth-callback-error">
        <h2>Login Failed</h2>
        <p>{error}</p>
        <button onClick={() => navigate("/login")}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="auth-callback">
      <div className="loading-spinner"></div>
      <h2>Logging you in...</h2>
    </div>
  );
}

export default AuthCallback;

