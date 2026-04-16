import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  listCognitoUsers,
  createCognitoUser,
  bulkUploadUsers,
  deleteCognitoUser,
  enableCognitoUser,
  disableCognitoUser,
  resetUserPassword,
  addUserToGroup,
  removeUserFromGroup,
} from '../api';
import '../styles/UserManagement.css';

function UserManagement() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [paginationToken, setPaginationToken] = useState(null);
  
  // Single user form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUser, setNewUser] = useState({
    email: '',
    name: '',
    group: 'Students_auth',
    temporary_password: '',
  });
  
  // Bulk upload state
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [bulkGroup, setBulkGroup] = useState('Students_auth');
  const [bulkResult, setBulkResult] = useState(null);
  
  // Action loading states
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await listCognitoUsers();
      setUsers(response.users || []);
      setPaginationToken(response.pagination_token);
    } catch (err) {
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const loadMoreUsers = async () => {
    if (!paginationToken) return;
    
    try {
      setLoading(true);
      const response = await listCognitoUsers(60, paginationToken);
      setUsers([...users, ...(response.users || [])]);
      setPaginationToken(response.pagination_token);
    } catch (err) {
      setError(err.message || 'Failed to load more users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setActionLoading({ ...actionLoading, create: true });
    
    try {
      await createCognitoUser(newUser);
      setSuccess(`User ${newUser.email} created successfully!`);
      setNewUser({ email: '', name: '', group: 'Students_auth', temporary_password: '' });
      setShowAddForm(false);
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to create user');
    } finally {
      setActionLoading({ ...actionLoading, create: false });
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setError('Please select a CSV file');
      return;
    }
    
    setError(null);
    setSuccess(null);
    setBulkResult(null);
    setActionLoading({ ...actionLoading, bulk: true });
    
    try {
      const result = await bulkUploadUsers(csvFile, bulkGroup);
      setBulkResult(result);
      if (result.successful > 0) {
        setSuccess(`Successfully created ${result.successful} users`);
        fetchUsers();
      }
    } catch (err) {
      setError(err.message || 'Failed to upload users');
    } finally {
      setActionLoading({ ...actionLoading, bulk: false });
    }
  };

  const handleDeleteUser = async (username) => {
    if (!confirm(`Are you sure you want to delete user ${username}?`)) return;
    
    setActionLoading({ ...actionLoading, [username]: 'delete' });
    try {
      await deleteCognitoUser(username);
      setSuccess(`User ${username} deleted successfully`);
      setUsers(users.filter(u => u.username !== username));
    } catch (err) {
      setError(err.message || 'Failed to delete user');
    } finally {
      setActionLoading({ ...actionLoading, [username]: null });
    }
  };

  const handleToggleEnabled = async (username, currentlyEnabled) => {
    setActionLoading({ ...actionLoading, [username]: 'toggle' });
    try {
      if (currentlyEnabled) {
        await disableCognitoUser(username);
        setSuccess(`User ${username} disabled`);
      } else {
        await enableCognitoUser(username);
        setSuccess(`User ${username} enabled`);
      }
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to toggle user status');
    } finally {
      setActionLoading({ ...actionLoading, [username]: null });
    }
  };

  const handleResetPassword = async (username) => {
    if (!confirm(`Reset password for ${username}? They will receive a new temporary password via email.`)) return;
    
    setActionLoading({ ...actionLoading, [username]: 'reset' });
    try {
      await resetUserPassword(username);
      setSuccess(`Password reset email sent to ${username}`);
    } catch (err) {
      setError(err.message || 'Failed to reset password');
    } finally {
      setActionLoading({ ...actionLoading, [username]: null });
    }
  };

  const handleGroupChange = async (username, group, action) => {
    setActionLoading({ ...actionLoading, [username]: 'group' });
    try {
      if (action === 'add') {
        await addUserToGroup(username, group);
        setSuccess(`User ${username} added to ${group}`);
      } else {
        await removeUserFromGroup(username, group);
        setSuccess(`User ${username} removed from ${group}`);
      }
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to update group membership');
    } finally {
      setActionLoading({ ...actionLoading, [username]: null });
    }
  };

  const getUserAttribute = (user, name) => {
    const attr = user.attributes?.find(a => a.name === name);
    return attr?.value || '';
  };

  const isAdmin = (user) => user.groups?.includes('Admin_auth');
  const isStudent = (user) => user.groups?.includes('Students_auth');

  return (
    <div className="user-management">
      <div className="user-management-header">
        <h1>User Management</h1>
        <div className="header-actions">
          <button 
            className="btn btn-primary"
            onClick={() => { setShowAddForm(true); setShowBulkUpload(false); }}
          >
            + Add User
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => { setShowBulkUpload(true); setShowAddForm(false); }}
          >
            📁 Bulk Upload
          </button>
          <button 
            className="btn btn-outline"
            onClick={fetchUsers}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>❌</span> {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      
      {success && (
        <div className="alert alert-success">
          <span>✓</span> {success}
          <button onClick={() => setSuccess(null)}>×</button>
        </div>
      )}

      {/* Add Single User Form */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Add New User</h2>
              <button className="close-btn" onClick={() => setShowAddForm(false)}>×</button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  required
                  placeholder="user@example.com"
                />
              </div>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>
              <div className="form-group">
                <label>Temporary Password</label>
                <input
                  type="text"
                  value={newUser.temporary_password}
                  onChange={(e) => setNewUser({ ...newUser, temporary_password: e.target.value })}
                  placeholder="Leave empty for auto-generated"
                />
                <small>If empty, a random password will be generated and sent via email</small>
              </div>
              <div className="form-group">
                <label>Role/Group</label>
                <select
                  value={newUser.group}
                  onChange={(e) => setNewUser({ ...newUser, group: e.target.value })}
                >
                  <option value="Students_auth">Student</option>
                  <option value="Admin_auth">Admin</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading.create}>
                  {actionLoading.create ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload Form */}
      {showBulkUpload && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2>Bulk Upload Users</h2>
              <button className="close-btn" onClick={() => { setShowBulkUpload(false); setBulkResult(null); }}>×</button>
            </div>
            <form onSubmit={handleBulkUpload}>
              <div className="form-group">
                <label>CSV File *</label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setCsvFile(e.target.files[0])}
                  required
                />
                <small>
                  CSV format: email, name (optional), password (optional)<br />
                  Example: john@example.com, John Doe, TempPass123!
                </small>
              </div>
              <div className="form-group">
                <label>Assign to Group</label>
                <select
                  value={bulkGroup}
                  onChange={(e) => setBulkGroup(e.target.value)}
                >
                  <option value="Students_auth">Students</option>
                  <option value="Admin_auth">Admins</option>
                </select>
              </div>
              
              {bulkResult && (
                <div className="bulk-result">
                  <h4>Upload Results:</h4>
                  <p>✓ Successful: {bulkResult.successful}</p>
                  <p>✗ Failed: {bulkResult.failed}</p>
                  {bulkResult.errors && bulkResult.errors.length > 0 && (
                    <div className="error-list">
                      <h5>Errors:</h5>
                      <ul>
                        {bulkResult.errors.map((err, i) => (
                          <li key={i}>{err.email}: {err.error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowBulkUpload(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading.bulk}>
                  {actionLoading.bulk ? 'Uploading...' : 'Upload Users'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="users-table-container">
        {loading && users.length === 0 ? (
          <div className="loading">Loading users...</div>
        ) : (
          <>
            <table className="users-table">
              <thead>
                <tr>
                  <th>Email / Username</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Groups</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.username} className={!u.enabled ? 'disabled-user' : ''}>
                    <td>
                      <div className="user-email">{getUserAttribute(u, 'email') || u.username}</div>
                      {getUserAttribute(u, 'email') && u.username !== getUserAttribute(u, 'email') && (
                        <small className="username">@{u.username}</small>
                      )}
                    </td>
                    <td>{getUserAttribute(u, 'name') || '-'}</td>
                    <td>
                      <span className={`status-badge ${u.enabled ? 'enabled' : 'disabled'}`}>
                        {u.enabled ? 'Active' : 'Disabled'}
                      </span>
                      {u.status && u.status !== 'CONFIRMED' && (
                        <span className="status-badge pending">{u.status}</span>
                      )}
                    </td>
                    <td>
                      <div className="groups">
                        {isAdmin(u) && <span className="group-badge admin">Admin</span>}
                        {isStudent(u) && <span className="group-badge student">Student</span>}
                        {!isAdmin(u) && !isStudent(u) && <span className="group-badge">None</span>}
                      </div>
                    </td>
                    <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="action-btn"
                          onClick={() => handleToggleEnabled(u.username, u.enabled)}
                          disabled={actionLoading[u.username]}
                          title={u.enabled ? 'Disable user' : 'Enable user'}
                        >
                          {u.enabled ? '🚫' : '✓'}
                        </button>
                        <button
                          className="action-btn"
                          onClick={() => handleResetPassword(u.username)}
                          disabled={actionLoading[u.username]}
                          title="Reset password"
                        >
                          🔑
                        </button>
                        <div className="dropdown">
                          <button className="action-btn" title="Manage groups">👥</button>
                          <div className="dropdown-content">
                            {!isStudent(u) && (
                              <button onClick={() => handleGroupChange(u.username, 'Students_auth', 'add')}>
                                Add to Students
                              </button>
                            )}
                            {isStudent(u) && (
                              <button onClick={() => handleGroupChange(u.username, 'Students_auth', 'remove')}>
                                Remove from Students
                              </button>
                            )}
                            {!isAdmin(u) && (
                              <button onClick={() => handleGroupChange(u.username, 'Admin_auth', 'add')}>
                                Add to Admins
                              </button>
                            )}
                            {isAdmin(u) && (
                              <button onClick={() => handleGroupChange(u.username, 'Admin_auth', 'remove')}>
                                Remove from Admins
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          className="action-btn delete"
                          onClick={() => handleDeleteUser(u.username)}
                          disabled={actionLoading[u.username]}
                          title="Delete user"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {paginationToken && (
              <div className="load-more">
                <button 
                  className="btn btn-outline"
                  onClick={loadMoreUsers}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : 'Load More Users'}
                </button>
              </div>
            )}
            
            {users.length === 0 && !loading && (
              <div className="no-users">No users found</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default UserManagement;
