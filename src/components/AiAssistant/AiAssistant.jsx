import { useState } from "react";
import { sendAiMessage } from "../../services/api";
import "./AiAssistant.css";

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "Hello! Welcome to Borana University. I am your AI assistant. How can I help you today?",
    },
  ]);

  async function handleSend(e) {
    e.preventDefault();

    const text = input.trim();

    if (!text || loading) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const reply = await sendAiMessage(text);

      setMessages((prev) => [...prev, { role: "ai", text: reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: err.message || "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-assistant-container">
      {/* AI CHAT WINDOW */}
      {open && (
        <div className="ai-chat-window">
          {/* HEADER */}
          <div className="ai-chat-header">
            <div className="ai-header-info">
              <div className="ai-header-icon">✦</div>

              <div>
                <h3>Borana AI Assistant</h3>
                <span className="ai-online-status">
                  <span className="ai-status-dot"></span>
                  Online · Ready to help
                </span>
              </div>
            </div>

            <button
              className="ai-close-button"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              type="button"
            >
              ×
            </button>
          </div>

          {/* CHAT MESSAGES */}
          <div className="ai-chat-messages">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`ai-message-row ${m.role === "user" ? "user-row" : "ai-row"}`}
              >
                {m.role === "ai" && <div className="ai-message-avatar">✦</div>}

                <div
                  className={`ai-message ${m.role === "user" ? "user-message" : "assistant-message"}`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="ai-message-row ai-row">
                <div className="ai-message-avatar">✦</div>
                <div className="ai-message assistant-message ai-typing">
                  AI is thinking...
                </div>
              </div>
            )}
          </div>

          {/* INPUT AREA */}
          <form className="ai-chat-form" onSubmit={handleSend}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about clubs, events..."
              disabled={loading}
              aria-label="Message Borana AI"
            />

            <button type="submit" disabled={loading || !input.trim()}>
              {loading ? "..." : "➤"}
            </button>
          </form>

          <div className="ai-chat-footer">Powered by Borana University AI</div>
        </div>
      )}

      {/* FLOATING AI BUTTON */}
      <button
        className={`ai-floating-button ${open ? "ai-button-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        type="button"
        aria-label={open ? "Close AI assistant" : "Ask Borana AI"}
        title="Ask Borana AI"
      >
        {open ? (
          <span className="ai-button-close-icon">×</span>
        ) : (
          <>
            <span className="ai-button-sparkle">✦</span>
            <span className="ai-button-label">AI</span>
          </>
        )}
      </button>

      {!open && <div className="ai-button-tooltip">Ask Borana AI</div>}
    </div>
  );
}
