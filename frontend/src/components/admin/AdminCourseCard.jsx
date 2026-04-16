import { Edit, Trash2, Eye, EyeOff, FileText } from "lucide-react";

function AdminCourseCard({ 
  id, 
  title, 
  description, 
  progress, 
  image, 
  category,
  difficulty,
  isPublished,
  onEdit, 
  onDelete 
}) {
  // Get difficulty badge color
  const getDifficultyColor = (level) => {
    switch (level) {
      case 'beginner': return '#10B981';
      case 'intermediate': return '#F59E0B';
      case 'advanced': return '#EF4444';
      default: return '#6B7280';
    }
  };

  return (
    <div className="admin-course-card">
      {/* TOP IMAGE */}
      <div className="course-top">
        {image ? (
          <img src={image} alt={title} className="course-image" />
        ) : (
          <div className="course-image-placeholder">
            <FileText size={40} />
          </div>
        )}
        {/* Status Badge */}
        <div className={`publish-badge ${isPublished ? 'published' : 'draft'}`}>
          {isPublished ? <Eye size={12} /> : <EyeOff size={12} />}
          {isPublished ? 'Published' : 'Draft'}
        </div>
      </div>

      {/* BODY */}
      <div className="course-body">
        <div className="course-meta">
          {category && (
            <span className="category-badge">{category}</span>
          )}
          {difficulty && (
            <span 
              className="difficulty-badge"
              style={{ backgroundColor: getDifficultyColor(difficulty) }}
            >
              {difficulty}
            </span>
          )}
        </div>
        
        <h3>{title}</h3>
        <p>{description}</p>

        {/* progress bar */}
        <div className="progress-container">
          <div
            className="progress-line"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <div className="course-footer">
          <span className="progress-text">Avg. Progress</span>
          <span className="progress-percent">{progress}%</span>
        </div>

        {/* Admin Actions */}
        <div className="admin-actions">
          <button className="edit-btn" onClick={() => onEdit(id)}>
            <Edit size={16} />
            Edit
          </button>
          <button className="delete-btn" onClick={() => onDelete(id)}>
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminCourseCard;
