import { useState, useEffect } from "react";
import { Search, Filter, RefreshCw } from "lucide-react";
import Sidebar from "../components/SideBar";
import Header from "../components/Header";
import CourseCard from "../components/CourseCard";
import ProgressCard from "../components/ProgressCard";
import { getCourses } from "../api";

function StudentDashboard() {
  // Courses state - fetched from backend (RDS)
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // search and Filter
  const [search, setSearch] = useState("");

  // Fetch published courses from backend
  const fetchCourses = async () => {
    try {
      setLoading(true);
      const data = await getCourses({ published_only: true });
      setCourses(data);
    } catch (err) {
      console.error("Error fetching courses:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load courses on mount
  useEffect(() => {
    fetchCourses();
  }, []);

  // this is used for filtering the course (Array Filtering)
  const filteredCourses = courses.filter((course) =>
    course.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <div className="main-content">
        <Header />

        {/* 🔹 Progress Section goes HERE */}
        <ProgressCard
          completion={0}
          courses={courses.length}
          student={0}
        />

        {/* 🔹 Courses Header Row */}
        <div className="courses-header">
          <h2>Available Courses</h2>

          <div className="course-actions">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button className="filter-btn" onClick={fetchCourses} disabled={loading}>
              <RefreshCw size={16} className={loading ? "spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="loading-state">
            <p>Loading courses...</p>
          </div>
        )}

        {/* 📦 Course Grid */}
        {!loading && (
          <div className="course-grid">
            {filteredCourses.map((course) => (
              <CourseCard 
                key={course.id} 
                id={course.id}
                title={course.title}
                description={course.description}
                progress={course.progress || 0}
                image={course.image_url}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredCourses.length === 0 && (
          <div className="empty-state">
            <p>No courses available yet. Check back later!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentDashboard;
