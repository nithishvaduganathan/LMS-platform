import { useState, useEffect } from "react";
import { Search, Filter, Plus, RefreshCw } from "lucide-react";
import Sidebar from "../components/SideBar";
import Header from "../components/Header";
import AdminCourseCard from "../components/admin/AdminCourseCard";
import CourseModal from "../components/admin/CourseModal";
import ProgressCard from "../components/ProgressCard";
import { useAuth } from "../context/AuthContext";
import {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  uploadCourseImage,
  uploadCourseResource,
  deleteCourseResource,
  getCourse,
  getAdminStats,
} from "../api";

function AdminPage() {
  const { isAdmin } = useAuth();
  
  // Courses state - fetched from backend (RDS)
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search state
  const [search, setSearch] = useState("");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" or "edit"
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [saving, setSaving] = useState(false);

  // Stats state
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalStudents: 0,
    avgProgress: 0,
  });

  // Fetch courses from backend (RDS)
  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCourses({ published_only: false });
      setCourses(data);
      // Update course count from fetched data
      setStats(prev => ({
        ...prev,
        totalCourses: data.length,
      }));
    } catch (err) {
      setError("Failed to load courses. Please try again.");
      console.error("Error fetching courses:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch admin stats
  const fetchStats = async () => {
    try {
      const data = await getAdminStats();
      setStats(prev => ({
        ...prev,
        totalCourses: data.courses?.total || prev.totalCourses,
        totalStudents: data.users?.students || 0,
        avgProgress: Math.round(data.enrollments?.average_progress || 0),
      }));
    } catch (err) {
      // Stats require admin auth - silently fail and use local course count
      console.warn("Could not fetch admin stats:", err.message);
    }
  };

  // Load courses and stats on mount
  useEffect(() => {
    fetchCourses();
    // Only fetch admin stats if user is an admin
    if (isAdmin) {
      fetchStats();
    }
  }, [isAdmin]);

  // Filter courses based on search
  const filteredCourses = courses.filter((course) =>
    course.title.toLowerCase().includes(search.toLowerCase())
  );

  // Handle Add New Course
  const handleAddCourse = () => {
    setSelectedCourse(null);
    setModalMode("add");
    setIsModalOpen(true);
  };

  // Handle Edit Course - fetch full course details with resources
  const handleEditCourse = async (id) => {
    try {
      const courseData = await getCourse(id);
      setSelectedCourse(courseData);
      setModalMode("edit");
      setIsModalOpen(true);
    } catch (err) {
      console.error("Error fetching course:", err);
      alert("Failed to load course details");
    }
  };

  // Handle Delete Course - deletes from RDS and S3 resources
  const handleDeleteCourse = async (id) => {
    if (window.confirm("Are you sure you want to delete this course? This will also delete all associated documents from storage.")) {
      try {
        await deleteCourse(id);
        setCourses(courses.filter((c) => c.id !== id));
        fetchStats();
      } catch (err) {
        console.error("Error deleting course:", err);
        alert("Failed to delete course. Please try again.");
      }
    }
  };

  // Handle Save Course - saves to RDS, uploads files to S3 with session names
  const handleSaveCourse = async (courseData, imageFile, filesWithSessions, sessions) => {
    setSaving(true);
    try {
      let savedCourse;

      if (modalMode === "edit") {
        // Update course in RDS
        savedCourse = await updateCourse(courseData.id, {
          title: courseData.title,
          description: courseData.description,
          category: courseData.category,
          difficulty: courseData.difficulty,
          duration_hours: courseData.duration_hours,
          is_published: courseData.is_published,
        });
      } else {
        // Create new course in RDS
        savedCourse = await createCourse({
          title: courseData.title,
          description: courseData.description,
          category: courseData.category,
          difficulty: courseData.difficulty,
          duration_hours: courseData.duration_hours,
        });
      }

      // Upload course image to S3 if provided
      if (imageFile) {
        try {
          const imageResult = await uploadCourseImage(savedCourse.id, imageFile);
          savedCourse.image_url = imageResult.image_url;
        } catch (err) {
          console.error("Error uploading image:", err);
        }
      }

      // Upload resource documents to S3 with session names
      if (filesWithSessions && filesWithSessions.length > 0) {
        for (const { file, sessionName } of filesWithSessions) {
          try {
            // Pass session name along with file
            await uploadCourseResource(savedCourse.id, file, file.name, sessionName);
          } catch (err) {
            console.error("Error uploading resource:", err);
          }
        }
      }

      // Refresh courses list from RDS
      await fetchCourses();
      fetchStats();
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving course:", err);
      alert("Failed to save course. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Handle delete resource from S3
  const handleDeleteResource = async (courseId, resourceId) => {
    try {
      await deleteCourseResource(courseId, resourceId);
      // Refresh the selected course
      if (selectedCourse) {
        const updatedCourse = await getCourse(courseId);
        setSelectedCourse(updatedCourse);
      }
    } catch (err) {
      console.error("Error deleting resource:", err);
      alert("Failed to delete resource");
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <div className="main-content">
        <Header />

        {/* Progress Section */}
        <ProgressCard
          completion={stats.avgProgress}
          courses={stats.totalCourses}
          student={stats.totalStudents}
        />

        {/* Courses Header Row */}
        <div className="courses-header">
          <h2>Manage Courses</h2>

          <div className="course-actions">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search courses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button className="filter-btn">
              <Filter size={16} />
              Filter
            </button>

            <button className="filter-btn" onClick={fetchCourses} disabled={loading}>
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              Refresh
            </button>

            <button className="add-course-btn" onClick={handleAddCourse}>
              <Plus size={16} />
              Add Course
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-state">
            <p>Loading courses...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={fetchCourses}>Try Again</button>
          </div>
        )}

        {/* Course Grid */}
        {!loading && !error && (
          <div className="course-grid">
            {filteredCourses.map((course) => (
              <AdminCourseCard
                key={course.id}
                id={course.id}
                title={course.title}
                description={course.description}
                progress={course.progress || 0}
                image={course.image_url}
                category={course.category}
                difficulty={course.difficulty}
                isPublished={course.is_published}
                onEdit={handleEditCourse}
                onDelete={handleDeleteCourse}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredCourses.length === 0 && (
          <div className="empty-state">
            <p>No courses found. Add a new course to get started!</p>
          </div>
        )}
      </div>

      {/* Course Modal - for adding/editing courses with S3 document upload */}
      <CourseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCourse}
        onDeleteResource={handleDeleteResource}
        course={selectedCourse}
        mode={modalMode}
        saving={saving}
      />
    </div>
  );
}

export default AdminPage;