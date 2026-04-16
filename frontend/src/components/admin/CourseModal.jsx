import { useState, useEffect, useRef } from "react";
import { X, Upload, FileText, Image, Trash2, Plus, Loader, FolderPlus, ChevronDown, ChevronUp } from "lucide-react";

function CourseModal({ isOpen, onClose, onSave, onDeleteResource, course, mode, saving }) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    difficulty: "beginner",
    duration_hours: 0,
    is_published: false,
  });

  // File upload states
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  
  // Session-based document organization
  const [sessions, setSessions] = useState([
    { id: 1, name: "Introduction", files: [], isOpen: true }
  ]);
  const [existingResources, setExistingResources] = useState([]);

  const imageInputRef = useRef(null);
  const fileInputRefs = useRef({});

  useEffect(() => {
    if (course && mode === "edit") {
      setFormData({
        id: course.id,
        title: course.title || "",
        description: course.description || "",
        category: course.category || "",
        difficulty: course.difficulty || "beginner",
        duration_hours: course.duration_hours || 0,
        is_published: course.is_published || false,
      });
      setImagePreview(course.image_url || null);
      setExistingResources(course.resources || []);
      
      // Group existing resources by session_name
      if (course.resources && course.resources.length > 0) {
        const sessionMap = {};
        course.resources.forEach((r) => {
          const sessionName = r.session_name || "Introduction";
          if (!sessionMap[sessionName]) {
            sessionMap[sessionName] = [];
          }
          sessionMap[sessionName].push(r);
        });
        
        const existingSessions = Object.entries(sessionMap).map(([name, files], index) => ({
          id: index + 1,
          name,
          existingFiles: files,
          files: [],
          isOpen: index === 0,
        }));
        
        if (existingSessions.length > 0) {
          setSessions(existingSessions);
        }
      }
    } else {
      setFormData({
        title: "",
        description: "",
        category: "",
        difficulty: "beginner",
        duration_hours: 0,
        is_published: false,
      });
      setImagePreview(null);
      setExistingResources([]);
      setSessions([{ id: 1, name: "Introduction", files: [], isOpen: true }]);
    }
    // Reset file selections
    setImageFile(null);
  }, [course, mode, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : 
              type === "number" ? Number(value) : value,
    }));
  };

  // Handle image file selection
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Please select an image file");
        return;
      }
      setImageFile(file);
      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setImagePreview(previewUrl);
    }
  };

  // Session management functions
  const addSession = () => {
    const newId = Math.max(...sessions.map(s => s.id), 0) + 1;
    setSessions([...sessions, { 
      id: newId, 
      name: `Session ${newId}`, 
      files: [], 
      existingFiles: [],
      isOpen: true 
    }]);
  };

  const removeSession = (sessionId) => {
    if (sessions.length <= 1) {
      alert("You must have at least one session");
      return;
    }
    setSessions(sessions.filter(s => s.id !== sessionId));
  };

  const updateSessionName = (sessionId, newName) => {
    setSessions(sessions.map(s => 
      s.id === sessionId ? { ...s, name: newName } : s
    ));
  };

  const toggleSession = (sessionId) => {
    setSessions(sessions.map(s => 
      s.id === sessionId ? { ...s, isOpen: !s.isOpen } : s
    ));
  };

  // Handle document file selection for a specific session
  const handleSessionFileSelect = (sessionId, e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const validTypes = ['application/pdf', 'video/mp4', 'video/webm', 'video/mov', 
                          'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                          'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
      return validTypes.includes(file.type) || file.name.endsWith('.pdf');
    });
    
    if (validFiles.length < files.length) {
      alert("Some files were skipped. Supported formats: PDF, DOC, DOCX, PPT, PPTX, MP4, WEBM");
    }
    
    setSessions(sessions.map(s => 
      s.id === sessionId 
        ? { ...s, files: [...(s.files || []), ...validFiles] }
        : s
    ));
  };

  // Remove pending file from session
  const handleRemoveSessionFile = (sessionId, fileIndex) => {
    setSessions(sessions.map(s => 
      s.id === sessionId 
        ? { ...s, files: s.files.filter((_, i) => i !== fileIndex) }
        : s
    ));
  };

  // Delete existing resource from S3
  const handleDeleteExistingResource = async (resourceId, sessionId) => {
    if (window.confirm("Are you sure you want to delete this document? This will remove it from storage.")) {
      if (onDeleteResource && course) {
        await onDeleteResource(course.id, resourceId);
        setSessions(sessions.map(s => 
          s.id === sessionId 
            ? { ...s, existingFiles: (s.existingFiles || []).filter(r => r.id !== resourceId) }
            : s
        ));
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Collect all files with their session names
    const allFilesWithSessions = sessions.flatMap(session => 
      (session.files || []).map(file => ({
        file,
        sessionName: session.name
      }))
    );
    onSave(formData, imageFile, allFilesWithSessions, sessions);
  };

  // Get file type icon
  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    if (['pdf'].includes(ext)) return '📄';
    if (['doc', 'docx'].includes(ext)) return '📝';
    if (['ppt', 'pptx'].includes(ext)) return '📊';
    if (['mp4', 'webm', 'mov'].includes(ext)) return '🎥';
    return '📁';
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content modal-large">
        <div className="modal-header">
          <h2>{mode === "edit" ? "Edit Course" : "Add New Course"}</h2>
          <button className="close-btn" onClick={onClose} disabled={saving}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {/* Basic Info Section */}
          <div className="form-section">
            <h3 className="section-title">Course Information</h3>
            
            <div className="form-group">
              <label htmlFor="title">Course Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter course title"
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter course description"
                rows={4}
                required
                disabled={saving}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  disabled={saving}
                >
                  <option value="">Select category</option>
                  <option value="programming">Programming</option>
                  <option value="ai">AI & Machine Learning</option>
                  <option value="cloud">Cloud Computing</option>
                  <option value="data">Data Science</option>
                  <option value="web">Web Development</option>
                  <option value="mobile">Mobile Development</option>
                  <option value="security">Cybersecurity</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="difficulty">Difficulty</label>
                <select
                  id="difficulty"
                  name="difficulty"
                  value={formData.difficulty}
                  onChange={handleChange}
                  disabled={saving}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="duration_hours">Duration (hours)</label>
                <input
                  type="number"
                  id="duration_hours"
                  name="duration_hours"
                  value={formData.duration_hours}
                  onChange={handleChange}
                  min={0}
                  step={0.5}
                  disabled={saving}
                />
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="is_published"
                    checked={formData.is_published}
                    onChange={handleChange}
                    disabled={saving}
                  />
                  <span>Publish Course</span>
                </label>
              </div>
            </div>
          </div>

          {/* Course Image Section - uploads to S3 */}
          <div className="form-section">
            <h3 className="section-title">
              <Image size={18} />
              Course Image (Stored in S3)
            </h3>
            
            <div className="image-upload-area">
              {imagePreview ? (
                <div className="image-preview">
                  <img src={imagePreview} alt="Course preview" />
                  <button 
                    type="button" 
                    className="remove-image-btn"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                    }}
                    disabled={saving}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div 
                  className="upload-placeholder"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <Upload size={32} />
                  <p>Click to upload course image</p>
                  <span>PNG, JPG up to 5MB</span>
                </div>
              )}
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageSelect}
                accept="image/*"
                style={{ display: 'none' }}
                disabled={saving}
              />
            </div>
          </div>

          {/* Sessions/Modules Section - uploads to S3 */}
          <div className="form-section">
            <div className="section-header-row">
              <h3 className="section-title">
                <FileText size={18} />
                Course Sessions & Documents
              </h3>
              <button
                type="button"
                className="add-session-btn"
                onClick={addSession}
                disabled={saving}
              >
                <FolderPlus size={16} />
                Add Session
              </button>
            </div>

            <div className="sessions-container">
              {sessions.map((session, sessionIndex) => (
                <div key={session.id} className="session-card">
                  {/* Session Header */}
                  <div className="session-header">
                    <div className="session-header-left">
                      <button
                        type="button"
                        className="toggle-session-btn"
                        onClick={() => toggleSession(session.id)}
                      >
                        {session.isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                      <input
                        type="text"
                        className="session-name-input"
                        value={session.name}
                        onChange={(e) => updateSessionName(session.id, e.target.value)}
                        placeholder="Session name"
                        disabled={saving}
                      />
                    </div>
                    <button
                      type="button"
                      className="remove-session-btn"
                      onClick={() => removeSession(session.id)}
                      disabled={saving || sessions.length <= 1}
                      title={sessions.length <= 1 ? "Cannot remove last session" : "Remove session"}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Session Content */}
                  {session.isOpen && (
                    <div className="session-content">
                      {/* Existing Files */}
                      {session.existingFiles && session.existingFiles.length > 0 && (
                        <div className="session-files">
                          <p className="files-label">Current Documents:</p>
                          <ul className="file-list">
                            {session.existingFiles.map((resource) => (
                              <li key={resource.id} className="file-item">
                                <span className="file-icon">{getFileIcon(resource.name)}</span>
                                <span className="file-name">{resource.name}</span>
                                <span className="file-type">{resource.file_type}</span>
                                <button
                                  type="button"
                                  className="delete-file-btn"
                                  onClick={() => handleDeleteExistingResource(resource.id, session.id)}
                                  disabled={saving}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Pending Files */}
                      {session.files && session.files.length > 0 && (
                        <div className="session-files pending">
                          <p className="files-label">Files to upload:</p>
                          <ul className="file-list">
                            {session.files.map((file, fileIndex) => (
                              <li key={fileIndex} className="file-item pending">
                                <span className="file-icon">{getFileIcon(file.name)}</span>
                                <span className="file-name">{file.name}</span>
                                <span className="file-size">
                                  {(file.size / 1024 / 1024).toFixed(2)} MB
                                </span>
                                <button
                                  type="button"
                                  className="delete-file-btn"
                                  onClick={() => handleRemoveSessionFile(session.id, fileIndex)}
                                  disabled={saving}
                                >
                                  <X size={14} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Add Files Button */}
                      <div className="add-files-area">
                        <button
                          type="button"
                          className="add-files-btn"
                          onClick={() => fileInputRefs.current[session.id]?.click()}
                          disabled={saving}
                        >
                          <Plus size={16} />
                          Add Documents to this Session
                        </button>
                        <input
                          type="file"
                          ref={(el) => fileInputRefs.current[session.id] = el}
                          onChange={(e) => handleSessionFileSelect(session.id, e)}
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.webm"
                          multiple
                          style={{ display: 'none' }}
                          disabled={saving}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <p className="upload-hint">Supported formats: PDF, DOC, DOCX, PPT, PPTX, MP4, WEBM</p>
          </div>

          {/* Data Storage Info */}
          <div className="storage-info">
            <p>
              <strong>💾 Data Storage:</strong> Course information is stored in <strong>AWS RDS</strong> database. 
              Images and documents are uploaded to <strong>AWS S3</strong> bucket.
            </p>
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="save-btn" disabled={saving}>
              {saving ? (
                <>
                  <Loader size={16} className="spin" />
                  Saving...
                </>
              ) : (
                mode === "edit" ? "Update Course" : "Create Course"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CourseModal;
