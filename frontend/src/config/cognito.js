// AWS Cognito Configuration
// These values come from your Cognito User Pool settings

const cognitoConfig = {
  // Your Cognito User Pool region
  region: 'us-east-1',
  
  // User Pool ID from Cognito console
  userPoolId: 'us-east-1_fLI3r7O5k',
  
  // App Client ID from Cognito console
  clientId: '44c2jpve2mm5qsgb8od8oo05qt',
  
  // Cognito Hosted UI domain (without https://)
  domain: 'us-east-1fli3r7o5k.auth.us-east-1.amazoncognito.com',
  
  // Redirect URLs
  redirectSignIn: `${window.location.origin}/callback`,
  redirectSignOut: window.location.origin,
  
  // OAuth scopes
  scopes: ['email', 'openid', 'profile'],
};

// Generate Cognito Hosted UI Login URL
export function getLoginUrl() {
  const params = new URLSearchParams({
    client_id: cognitoConfig.clientId,
    response_type: 'token',
    scope: cognitoConfig.scopes.join(' '),
    redirect_uri: cognitoConfig.redirectSignIn,
  });
  
  return `https://${cognitoConfig.domain}/login?${params.toString()}`;
}

// Generate Cognito Hosted UI Signup URL
export function getSignupUrl() {
  const params = new URLSearchParams({
    client_id: cognitoConfig.clientId,
    response_type: 'token',
    scope: cognitoConfig.scopes.join(' '),
    redirect_uri: cognitoConfig.redirectSignIn,
  });
  
  return `https://${cognitoConfig.domain}/signup?${params.toString()}`;
}

// Generate Cognito Logout URL
export function getLogoutUrl() {
  const params = new URLSearchParams({
    client_id: cognitoConfig.clientId,
    logout_uri: cognitoConfig.redirectSignOut,
  });
  
  return `https://${cognitoConfig.domain}/logout?${params.toString()}`;
}

// Get stored token
export function getToken() {
  return localStorage.getItem('id_token');
}

// Check if user is authenticated
export function isAuthenticated() {
  const token = getToken();
  if (!token) return false;
  
  try {
    // Check if token is expired
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiry = payload.exp * 1000; // Convert to milliseconds
    return Date.now() < expiry;
  } catch {
    return false;
  }
}

// Get user info from token
export function getUserFromToken() {
  const token = getToken();
  if (!token) return null;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      id: payload.sub,
      email: payload.email,
      username: payload['cognito:username'],
      groups: payload['cognito:groups'] || [],
      isAdmin: (payload['cognito:groups'] || []).includes('Admin_auth'),
      isStudent: (payload['cognito:groups'] || []).includes('Students_auth'),
    };
  } catch {
    return null;
  }
}

// Login - redirect to Cognito Hosted UI
export function login() {
  window.location.href = getLoginUrl();
}

// Signup - redirect to Cognito Hosted UI
export function signup() {
  window.location.href = getSignupUrl();
}

// Logout - clear token and redirect to Cognito logout
export function logout() {
  localStorage.removeItem('id_token');
  localStorage.removeItem('access_token');
  window.location.href = getLogoutUrl();
}

// Simple logout - just clear local storage
export function localLogout() {
  localStorage.removeItem('id_token');
  localStorage.removeItem('access_token');
  window.location.href = '/';
}

export default cognitoConfig;
