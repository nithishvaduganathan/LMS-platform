import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { BsFileEarmarkPdf } from "react-icons/bs";
import { FaAngleUp, FaCheckCircle } from "react-icons/fa";
import { MdAssignment, MdQuiz, MdLock } from "react-icons/md";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { FiX, FiSend, FiMessageCircle } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import { getCourse, updateCourseProgress, getResourcePresignedUrl, sendCourseRAGMessage } from "../api";

function CourseDetail() {
  const { id } = useParams();

  // Course data state
  const [course, setCourse] = useState(null);
  const [resources, setResources] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // PDF viewer state
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [presignedUrl, setPresignedUrl] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [openSections, setOpenSections] = useState({});

  // Progress tracking
  const [completedFiles, setCompletedFiles] = useState([]);
  const [progress, setProgress] = useState(0);

  // Chat state
  const [openChatbot, setOpenChatbot] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Fetch course data from API
  useEffect(() => {
    fetchCourseData();
  }, [id]);

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError(null);

      const courseData = await getCourse(id);
      setCourse(courseData);
      setProgress(courseData.progress || 0);

      // Set resources from course data
      if (courseData.resources) {
        setResources(courseData.resources);
      }

      // Set modules from course data
      if (courseData.modules && courseData.modules.length > 0) {
        setModules(courseData.modules);
        // Open first section by default
        setOpenSections({ 0: true });
      } else {
        // Group resources into default sections if no modules
        setModules(groupResourcesIntoSections(courseData.resources || []));
        setOpenSections({ 0: true });
      }
    } catch (err) {
      console.error("Error fetching course:", err);
      setError("Failed to load course. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Group resources into sections if no modules defined
  const groupResourcesIntoSections = (resources) => {
    if (!resources || resources.length === 0) return [];

    // Group by session_name if available, otherwise group all together
    const sessionMap = {};
    
    resources.forEach((r) => {
      const sessionName = r.session_name || "Introduction";
      if (!sessionMap[sessionName]) {
        sessionMap[sessionName] = [];
      }
      sessionMap[sessionName].push({
        id: r.id,
        title: r.name,
        fileUrl: r.file_url,
        fileType: r.file_type,
        type: r.file_type === "assessment" ? "assessment" : "pdf",
      });
    });

    return Object.entries(sessionMap).map(([name, files], index) => ({
      id: index,
      title: name,
      isLocked: false,
      files: files,
    }));
  };

  const handleSectionClick = (sectionId) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const handleFileSelect = async (file, sectionLocked) => {
    if (sectionLocked) return;
    
    setSelectedPdf(file);
    setPresignedUrl(null);
    setPdfLoading(true);

    try {
      if (file.id) {
        const result = await getResourcePresignedUrl(file.id);
        setPresignedUrl(result.presigned_url);
      } else {
        setPresignedUrl(file.fileUrl);
      }
    } catch (err) {
      console.error("Error getting presigned URL:", err);
      setPresignedUrl(file.fileUrl);
    } finally {
      setPdfLoading(false);
    }
  };

  const handleMarkAsDone = async () => {
    if (!selectedPdf) return;

    if (!completedFiles.includes(selectedPdf.id)) {
      const updatedCompleted = [...completedFiles, selectedPdf.id];
      setCompletedFiles(updatedCompleted);

      // Calculate new progress based on all files
      const totalFiles = modules.reduce((sum, m) => sum + (m.files?.length || 0), 0) || 1;
      const newProgress = Math.round((updatedCompleted.length / totalFiles) * 100);
      setProgress(newProgress);

      try {
        await updateCourseProgress(id, {
          progress_percent: newProgress,
          is_completed: newProgress === 100,
        });
      } catch (err) {
        console.error("Error updating progress:", err);
      }
    }
  };

  const isFileCompleted = (fileId) => {
    return completedFiles.includes(fileId);
  };

  // Chat functions
  const handleSendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput;
    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setChatLoading(true);

    try {
      // Build chat history for context
      const chatHistory = chatMessages
        .reduce((acc, msg, i, arr) => {
          if (msg.role === "user" && arr[i + 1]?.role === "assistant") {
            acc.push({
              user: msg.content,
              assistant: arr[i + 1].content,
            });
          }
          return acc;
        }, [])
        .slice(-5); // Last 5 exchanges

      // Use course-specific RAG chat
      const response = await sendCourseRAGMessage(id, userMessage, chatHistory);
      
      // Build response with source citations if available
      let responseContent = response.response;
      if (response.sources && response.sources.length > 0) {
        const uniquePages = [...new Set(response.sources.map(s => s.page_number))];
        if (uniquePages.length > 0) {
          responseContent += `\n\n📚 *Sources: Pages ${uniquePages.join(", ")}*`;
        }
      }
      
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: responseContent },
      ]);
    } catch (err) {
      console.error("RAG chat error:", err);
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I couldn't process your request. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-center">
          <AiOutlineLoading3Quarters className="animate-spin text-4xl text-teal-400 mx-auto mb-4" />
          <p className="text-gray-300">Loading course...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !course) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || "Course not found 😵"}</p>
          <button
            onClick={fetchCourseData}
            className="px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-500"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* HEADER - Dark theme matching image */}
      <header className="bg-gray-800 text-white px-6 py-4 text-xl font-semibold border-b border-gray-700">
        {course.title}
      </header>

      <div className="flex h-[calc(100vh-64px)]">
        {/* LEFT - PDF VIEWER */}
        <div className="flex-1 bg-gray-800 m-4 mr-2 rounded-lg overflow-hidden flex flex-col">
          {!selectedPdf ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <BsFileEarmarkPdf className="text-6xl mx-auto mb-4 text-gray-500" />
                <p>Select a document from the right to view</p>
              </div>
            </div>
          ) : pdfLoading ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <div className="text-center">
                <AiOutlineLoading3Quarters className="animate-spin text-4xl text-teal-400 mx-auto mb-4" />
                <p>Loading document...</p>
              </div>
            </div>
          ) : (
            <>
              <iframe
                src={`${presignedUrl}#toolbar=0&navpanes=0`}
                title="PDF Viewer"
                className="flex-1 w-full border-0 bg-white"
              />

              <div className="flex items-center justify-end bg-gray-800 px-4 py-3 border-t border-gray-700">
                <button
                  onClick={handleMarkAsDone}
                  disabled={isFileCompleted(selectedPdf.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all ${
                    isFileCompleted(selectedPdf.id)
                      ? "bg-teal-600 text-white cursor-default"
                      : "bg-teal-600 text-white hover:bg-teal-500"
                  }`}
                >
                  <FaCheckCircle />
                  {isFileCompleted(selectedPdf.id) ? "Completed" : "Completed"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* RIGHT - SIDEBAR */}
        <div className="w-80 bg-white m-4 ml-2 rounded-lg flex flex-col overflow-hidden shadow-lg">
          {/* Progress Section */}
          <div className="flex items-center gap-3 p-4 border-b">
            <span className="font-semibold text-gray-800">Your progress</span>
            <div className="flex-1 bg-gray-200 rounded-full h-2.5">
              <div
                className="bg-teal-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-bold text-teal-600">{progress}%</span>
          </div>

          {/* Sections List */}
          <div className="flex-1 overflow-y-auto">
            {modules.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-500 p-4">
                <p>No content available for this course yet.</p>
              </div>
            ) : (
              <div>
                {modules.map((section, sectionIndex) => {
                  const isOpen = openSections[sectionIndex];
                  const isLocked = section.isLocked;
                  const files = section.files || section.lessons || [];

                  return (
                    <div key={section.id || sectionIndex} className="border-b border-gray-100">
                      {/* Section Header */}
                      <div
                        onClick={() => !isLocked && handleSectionClick(sectionIndex)}
                        className={`flex justify-between items-center px-4 py-4 cursor-pointer transition-colors ${
                          isLocked 
                            ? "bg-gray-50 text-gray-400 cursor-not-allowed" 
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800">{section.title}</span>
                          {isLocked && <MdLock className="text-gray-400" />}
                        </div>
                        {!isLocked && (
                          <FaAngleUp
                            className={`transition-transform duration-200 text-gray-500 ${
                              isOpen ? "" : "rotate-180"
                            }`}
                          />
                        )}
                      </div>

                      {/* Section Files */}
                      {isOpen && !isLocked && (
                        <ul className="bg-white">
                          {files.map((file) => {
                            const isAssessment = file.type === "assessment" || file.fileType === "assessment";
                            const isCompleted = isFileCompleted(file.id);
                            const isSelected = selectedPdf?.id === file.id;

                            return (
                              <li
                                key={file.id}
                                onClick={() => handleFileSelect(file, isLocked)}
                                className={`flex items-center justify-between px-4 py-3 cursor-pointer border-t border-gray-50 transition-colors ${
                                  isSelected
                                    ? "bg-teal-50 border-l-4 border-l-teal-600"
                                    : "hover:bg-gray-50"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  {isAssessment ? (
                                    <MdQuiz className="text-orange-500 text-lg" />
                                  ) : (
                                    <BsFileEarmarkPdf className="text-gray-400 text-lg" />
                                  )}
                                  <span className={`text-sm ${isAssessment ? "text-orange-600 font-medium" : "text-gray-700"}`}>
                                    {file.title || file.label || file.name}
                                  </span>
                                </div>
                                {isCompleted && (
                                  <FaCheckCircle className="text-teal-500" />
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FLOATING AI BUTTON */}
      <div
        className="fixed bottom-6 right-6 w-14 h-14 bg-teal-600 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-teal-500 transition-colors z-50"
        onClick={() => setOpenChatbot((prev) => !prev)}
      >
        <FiMessageCircle className="text-white" size={24} />
      </div>

      {/* CHATBOT PANEL */}
      {openChatbot && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
          {/* Chat Header */}
          <div className="flex items-center justify-between bg-teal-600 text-white px-4 py-3">
            <div>
              <span className="font-semibold">AI Course Assistant</span>
              <p className="text-xs text-teal-100">Powered by course materials</p>
            </div>
            <button
              onClick={() => setOpenChatbot(false)}
              className="hover:bg-teal-500 p-1 rounded"
            >
              <FiX size={20} />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {chatMessages.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <p className="mb-2">👋 Hello!</p>
                <p className="text-sm">Ask me anything about <strong>{course.title}</strong>!</p>
                <p className="text-xs mt-2 text-gray-400">I'll answer based on the course PDFs</p>
              </div>
            )}
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] px-4 py-2 rounded-lg ${
                  msg.role === "user"
                    ? "bg-teal-600 text-white ml-auto"
                    : "bg-white text-gray-800 shadow-sm border border-gray-100"
                }`}
              >
                {msg.role === "user" ? (
                  <div className="whitespace-pre-wrap text-sm">{msg.content}</div>
                ) : (
                  <div className="text-sm prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0 prose-strong:text-gray-900">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                )}
              </div>
            ))}
            {chatLoading && (
              <div className="bg-white text-gray-800 px-4 py-2 rounded-lg max-w-[80%] flex items-center gap-2 shadow-sm border border-gray-100">
                <AiOutlineLoading3Quarters className="animate-spin text-teal-600" />
                <span className="text-sm">Searching course materials...</span>
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div className="flex items-center gap-2 p-4 border-t bg-white">
            <input
              type="text"
              placeholder="Ask about course content..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
              disabled={chatLoading}
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleSendMessage}
              disabled={chatLoading}
              className="p-2 bg-teal-600 text-white rounded-lg hover:bg-teal-500 disabled:opacity-50"
            >
              <FiSend size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CourseDetail;
