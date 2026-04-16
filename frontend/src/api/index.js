// API configuration and service functions for AI-Powered LMS

// In development with Vite proxy, use empty string (relative URLs)
// In production, set VITE_API_URL to your backend URL
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Get the authentication token from localStorage
 */
function getAuthToken() {
  return localStorage.getItem('id_token');
}

/**
 * Get authorization headers for API requests
 */
function getAuthHeaders() {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  };
}

/**
 * Handle API response
 */
async function handleResponse(response) {
  if (response.status === 401) {
    localStorage.removeItem('id_token');
    window.location.href = '/login';
    throw new Error('Authentication required');
  }
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `API Error: ${response.status}`);
  }
  
  if (response.status === 204) {
    return null;
  }
  
  return await response.json();
}

/**
 * Base fetch wrapper with error handling and authentication
 */
async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    
    if (response.status === 401) {
      // Token expired or invalid - redirect to login
      localStorage.removeItem('id_token');
      window.location.href = '/login';
      throw new Error('Authentication required');
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `API Error: ${response.status} ${response.statusText}`);
    }
    
    // Handle 204 No Content
    if (response.status === 204) {
      return null;
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
}

// ============ Health & Config ============

/**
 * Health check
 */
export async function checkHealth() {
  return fetchAPI('/api/health');
}

/**
 * Get frontend configuration (Cognito settings, etc.)
 */
export async function getConfig() {
  return fetchAPI('/api/config');
}

// ============ Authentication ============

/**
 * Verify current token
 */
export async function verifyToken() {
  return fetchAPI('/api/auth/verify', { method: 'POST' });
}

/**
 * Get current user info
 */
export async function getCurrentUser() {
  return fetchAPI('/api/auth/me');
}

/**
 * Update current user profile
 */
export async function updateProfile(data) {
  return fetchAPI('/api/auth/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * Promote current user to admin (Development only)
 */
export async function makeCurrentUserAdmin() {
  return fetchAPI('/api/auth/make-admin', {
    method: 'POST',
  });
}

/**
 * Get Cognito configuration
 */
export async function getCognitoConfig() {
  return fetchAPI('/api/auth/cognito/config');
}

// ============ Courses ============

/**
 * Get all courses
 */
export async function getCourses(params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const endpoint = queryString ? `/api/courses?${queryString}` : '/api/courses';
  return fetchAPI(endpoint);
}

/**
 * Get a specific course by ID
 */
export async function getCourse(courseId) {
  return fetchAPI(`/api/courses/${courseId}`);
}

/**
 * Create a new course (Admin)
 */
export async function createCourse(courseData) {
  return fetchAPI('/api/courses', {
    method: 'POST',
    body: JSON.stringify(courseData),
  });
}

/**
 * Update a course (Admin)
 */
export async function updateCourse(courseId, courseData) {
  return fetchAPI(`/api/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(courseData),
  });
}

/**
 * Delete a course (Admin)
 */
export async function deleteCourse(courseId) {
  return fetchAPI(`/api/courses/${courseId}`, {
    method: 'DELETE',
  });
}

/**
 * Enroll in a course
 */
export async function enrollInCourse(courseId) {
  return fetchAPI(`/api/courses/${courseId}/enroll`, {
    method: 'POST',
  });
}

/**
 * Get course resources
 */
export async function getCourseResources(courseId) {
  return fetchAPI(`/api/courses/${courseId}/resources`);
}

// ============ Progress ============

/**
 * Get overall learning progress
 */
export async function getProgress() {
  return fetchAPI('/api/progress');
}

/**
 * Get enrolled courses with progress
 */
export async function getEnrolledCourses() {
  return fetchAPI('/api/progress/courses');
}

/**
 * Get progress for a specific course
 */
export async function getCourseProgress(courseId) {
  return fetchAPI(`/api/progress/courses/${courseId}`);
}

/**
 * Update course progress
 */
export async function updateCourseProgress(courseId, progressData) {
  return fetchAPI(`/api/progress/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(progressData),
  });
}

/**
 * Update lesson progress
 */
export async function updateLessonProgress(lessonId, progressData) {
  return fetchAPI(`/api/progress/lessons/${lessonId}`, {
    method: 'PUT',
    body: JSON.stringify(progressData),
  });
}

// ============ Chat ============

/**
 * Send a chat message and get AI response
 */
export async function sendChatMessage(message, courseContext = null) {
  const queryString = courseContext ? `?course_context=${encodeURIComponent(courseContext)}` : '';
  return fetchAPI(`/api/chat${queryString}`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

/**
 * Send a message to course-specific RAG chatbot
 * Uses course PDFs as context for AI responses
 */
export async function sendCourseRAGMessage(courseId, message, chatHistory = null) {
  return fetchAPI(`/api/chat/course/${courseId}`, {
    method: 'POST',
    body: JSON.stringify({ 
      message,
      chat_history: chatHistory 
    }),
  });
}

/**
 * Get RAG statistics for a course
 */
export async function getCourseRAGStats(courseId) {
  return fetchAPI(`/api/chat/course/${courseId}/stats`);
}

/**
 * Reindex course documents for RAG
 */
export async function reindexCourseDocuments(courseId) {
  return fetchAPI(`/api/chat/course/${courseId}/reindex`, {
    method: 'POST',
  });
}

/**
 * Get chat history
 */
export async function getChatHistory(limit = 50) {
  return fetchAPI(`/api/chat/history?limit=${limit}`);
}

/**
 * Clear chat history
 */
export async function clearChatHistory() {
  return fetchAPI('/api/chat/history', {
    method: 'DELETE',
  });
}

// ============ File Upload ============

/**
 * Get presigned URL for file upload
 */
export async function getUploadUrl(filename, contentType, folder = 'uploads') {
  return fetchAPI('/api/upload/presigned-url', {
    method: 'POST',
    body: JSON.stringify({ filename, content_type: contentType, folder }),
  });
}

/**
 * Get presigned URL for viewing/downloading a resource
 */
export async function getResourcePresignedUrl(resourceId) {
  return fetchAPI(`/api/upload/resource/${resourceId}/presigned-url`);
}

/**
 * Upload file directly to S3 using presigned URL
 */
export async function uploadFileToS3(presignedUrl, file) {
  const response = await fetch(presignedUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type,
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to upload file to S3');
  }
  
  return true;
}

/**
 * Upload course resource (Admin)
 */
export async function uploadCourseResource(courseId, file, name = null, sessionName = null) {
  const formData = new FormData();
  formData.append('file', file);
  if (name) {
    formData.append('name', name);
  }
  if (sessionName) {
    formData.append('session_name', sessionName);
  }
  
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/api/upload/course/${courseId}/resource`, {
    method: 'POST',
    headers: {
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: formData,
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to upload resource');
  }
  
  return response.json();
}

/**
 * Upload course image (Admin)
 */
export async function uploadCourseImage(courseId, file) {
  const formData = new FormData();
  formData.append('file', file);
  
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/api/upload/course-image/${courseId}`, {
    method: 'POST',
    headers: {
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
    body: formData,
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to upload image');
  }
  
  return response.json();
}

/**
 * Delete course resource (Admin)
 */
export async function deleteCourseResource(courseId, resourceId) {
  return fetchAPI(`/api/upload/course/${courseId}/resource/${resourceId}`, {
    method: 'DELETE',
  });
}

// ============ Admin ============

/**
 * Get admin statistics
 */
export async function getAdminStats() {
  return fetchAPI('/api/admin/stats');
}

/**
 * Get all users (Admin)
 */
export async function getAllUsers(params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const endpoint = queryString ? `/api/admin/users?${queryString}` : '/api/admin/users';
  return fetchAPI(endpoint);
}

/**
 * Update user role (Admin)
 */
export async function updateUserRole(userId, role) {
  return fetchAPI(`/api/admin/users/${userId}/role?role=${role}`, {
    method: 'PUT',
  });
}

/**
 * Get all courses including unpublished (Admin)
 */
export async function getAllCoursesAdmin() {
  return fetchAPI('/api/admin/courses/all');
}

/**
 * Get students enrolled in a course (Admin)
 */
export async function getCourseStudents(courseId) {
  return fetchAPI(`/api/admin/courses/${courseId}/students`);
}

// ============ Utility ============

/**
 * Check if user is authenticated
 */
export function isAuthenticated() {
  return !!getAuthToken();
}

// ============================================================================
// USER MANAGEMENT (COGNITO ADMIN)
// ============================================================================

/**
 * Create a single Cognito user
 */
export async function createCognitoUser(userData) {
  const response = await fetch(`${API_BASE_URL}/admin/users/create`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(userData),
  });
  return handleResponse(response);
}

/**
 * Bulk upload users from CSV file
 */
export async function bulkUploadUsers(file, group = 'Students_auth') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('group', group);
  
  const response = await fetch(`${API_BASE_URL}/admin/users/bulk-upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getAuthToken()}`,
    },
    body: formData,
  });
  return handleResponse(response);
}

/**
 * List all Cognito users
 */
export async function listCognitoUsers(limit = 60, paginationToken = null) {
  let url = `${API_BASE_URL}/admin/users/list?limit=${limit}`;
  if (paginationToken) {
    url += `&pagination_token=${encodeURIComponent(paginationToken)}`;
  }
  const response = await fetch(url, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Get a specific Cognito user
 */
export async function getCognitoUser(username) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Delete a Cognito user
 */
export async function deleteCognitoUser(username) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Enable a Cognito user
 */
export async function enableCognitoUser(username) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}/enable`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Disable a Cognito user
 */
export async function disableCognitoUser(username) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}/disable`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Reset a user's password (sends temp password via email)
 */
export async function resetUserPassword(username) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}/reset-password`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

/**
 * Add user to a Cognito group
 */
export async function addUserToGroup(username, group) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}/add-to-group`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ group }),
  });
  return handleResponse(response);
}

/**
 * Remove user from a Cognito group
 */
export async function removeUserFromGroup(username, group) {
  const response = await fetch(`${API_BASE_URL}/admin/users/${encodeURIComponent(username)}/remove-from-group`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ group }),
  });
  return handleResponse(response);
}

/**
 * Get user role from token
 */
export function getUserRole() {
  const token = getAuthToken();
  if (!token) return null;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const groups = payload['cognito:groups'] || [];
    
    if (groups.includes('Admin_auth')) return 'admin';
    if (groups.includes('Students_auth')) return 'student';
    return 'user';
  } catch {
    return null;
  }
}

/**
 * Logout - clear token and redirect
 */
export function logout() {
  localStorage.removeItem('id_token');
  window.location.href = '/';
}

export default {
  // Health & Config
  checkHealth,
  getConfig,
  
  // Auth
  verifyToken,
  getCurrentUser,
  updateProfile,
  getCognitoConfig,
  isAuthenticated,
  getUserRole,
  logout,
  
  // Courses
  getCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  getCourseResources,
  
  // Progress
  getProgress,
  getEnrolledCourses,
  getCourseProgress,
  updateCourseProgress,
  updateLessonProgress,
  
  // Chat
  sendChatMessage,
  getChatHistory,
  clearChatHistory,
  
  // Upload
  getUploadUrl,
  uploadFileToS3,
  uploadCourseResource,
  uploadCourseImage,
  deleteCourseResource,
  
  // Admin
  getAdminStats,
  getAllUsers,
  updateUserRole,
  getAllCoursesAdmin,
  getCourseStudents,
  
  // User Management (Cognito Admin)
  createCognitoUser,
  bulkUploadUsers,
  listCognitoUsers,
  getCognitoUser,
  deleteCognitoUser,
  enableCognitoUser,
  disableCognitoUser,
  resetUserPassword,
  addUserToGroup,
  removeUserFromGroup,
};
