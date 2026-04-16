import { useState } from "react";
import Sidebar from "../components/SideBar";
import Header from "../components/Header";
import { sendChatMessage } from "../api";

import { Bot } from "lucide-react";

function ChatPage() {
  // 1️⃣ stores all chat messages
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi 👋 How can I help you?" }
  ]);

  // 2️⃣ stores what user types
  const [input, setInput] = useState("");

  // 3️⃣ loading state for API calls
  const [isLoading, setIsLoading] = useState(false);

  // 4️⃣ runs when user clicks Send
  async function handleSend() {
    if (!input.trim() || isLoading) return;

    const userMessage = input;
    
    // add user message
    setMessages(prev => [...prev, { from: "user", text: userMessage }]);
    setInput("");
    setIsLoading(true);

    try {
      // Call backend API
      const response = await sendChatMessage(userMessage);
      setMessages(prev => [...prev, { from: "bot", text: response.reply }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [
        ...prev,
        { from: "bot", text: "Sorry, I'm having trouble connecting. Please try again." }
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Enter key press
  function handleKeyPress(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <div className="main-content">
        <Header />

        <div className="chat-page">
          {/* HEADER */}
          <div className="chat-header">
            <Bot size={30}></Bot> 
          </div>

          {/* MESSAGES */}
          <div className="chat-body">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={
                  msg.from === "user"
                    ? "chat-msg user"
                    : "chat-msg bot"
                }
              >
                {msg.text}
              </div>
            ))}
          </div>

          {/* INPUT */}
          <div className="chat-footer">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              disabled={isLoading}
            />
            <button onClick={handleSend} disabled={isLoading}>
              {isLoading ? "..." : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChatPage;
