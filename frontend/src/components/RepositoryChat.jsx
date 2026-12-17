import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./RepositoryChat.css";

function createConversation() {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: "New conversation",
    messages: [],
  };
}

function RepositoryChat({ repository, repoId }) {
  const [conversations, setConversations] = useState(() => [createConversation()]);
  const [activeId, setActiveId] = useState(() => conversations[0]?.id);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesContainer = useRef(null);
  const nearBottomRef = useRef(true);
  const previousActiveIdRef = useRef(activeId);
  const [showScrollToLatest, setShowScrollToLatest] = useState(false);

  const activeConversation = conversations.find((conversation) => conversation.id === activeId) || conversations[0];

  function scrollToLatest() {
    const container = messagesContainer.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
    nearBottomRef.current = true;
    setShowScrollToLatest(false);
  }

  useEffect(() => {
    const activeConversationChanged = previousActiveIdRef.current !== activeId;
    previousActiveIdRef.current = activeId;
    const frame = requestAnimationFrame(() => {
      if (activeConversationChanged || nearBottomRef.current) scrollToLatest();
    });
    return () => cancelAnimationFrame(frame);
  }, [activeConversation?.messages, loading, activeId]);

  function handleMessagesScroll() {
    const container = messagesContainer.current;
    if (!container) return;
    const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    nearBottomRef.current = atBottom;
    setShowScrollToLatest(!atBottom);
  }

  function updateActiveConversation(updater) {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === activeConversation.id
          ? updater(conversation)
          : conversation
      )
    );
  }

  function startConversation() {
    const conversation = createConversation();
    setConversations((current) => [conversation, ...current]);
    setActiveId(conversation.id);
    setQuestion("");
    setError("");
  }

  async function submitQuestion(event) {
    event?.preventDefault();
    const text = question.trim();
    if (!text || loading) return;
    if (repoId === null || repoId === undefined || !/^[1-9]\d*$/.test(String(repoId))) {
      setError("This repository's GitHub ID is unavailable.");
      return;
    }

    setError("");
    setQuestion("");
    setLoading(true);
    updateActiveConversation((conversation) => ({
      ...conversation,
      title: conversation.messages.length === 0
        ? text.slice(0, 34) + (text.length > 34 ? "..." : "")
        : conversation.title,
      messages: [...conversation.messages, { role: "user", content: text }],
    }));

    try {
      const response = await fetch("http://localhost:5000/api/rag/ask", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, repoId: String(repoId) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Unable to answer the question.");

      updateActiveConversation((conversation) => ({
        ...conversation,
        messages: [
          ...conversation.messages,
          {
            role: "assistant",
            content: data.answer || "No answer was returned.",
            sources: Array.isArray(data.sources) ? data.sources : [],
          },
        ],
      }));
    } catch (err) {
      const message = err.message || "Unable to answer the question.";
      setError(message);
      updateActiveConversation((conversation) => ({
        ...conversation,
        messages: [
          ...conversation.messages,
          { role: "assistant", content: `Sorry, I couldn't complete that request. ${message}`, isError: true },
        ],
      }));
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitQuestion();
    }
  }

  return (
    <section className="repository-chat" role="tabpanel" aria-label="Repository chat">
      <aside className="chat-conversations" aria-label="Conversations">
        <div className="chat-conversations-header">
          <h2>Conversations</h2>
          <button type="button" onClick={startConversation}>New</button>
        </div>
        <div className="chat-conversation-list">
          {conversations.map((conversation) => (
            <button
              type="button"
              key={conversation.id}
              className={conversation.id === activeId ? "active" : ""}
              onClick={() => {
                setActiveId(conversation.id);
                setError("");
              }}
            >
              {conversation.title}
            </button>
          ))}
        </div>
      </aside>

      <div className="chat-main">
        <header className="chat-header">
          <div>
            <h2>Ask about {repository.name}</h2>
            <p>Answers are generated from this repository.</p>
          </div>
        </header>

        <div
          ref={messagesContainer}
          className="chat-messages"
          aria-live="polite"
          onScroll={handleMessagesScroll}
        >
          {activeConversation.messages.length === 0 && (
            <div className="chat-empty">
              <strong>Explore this repository</strong>
              <p>Ask about architecture, authentication, setup, or specific files.</p>
            </div>
          )}
          {activeConversation.messages.map((message, index) => (
            <article
              className={`chat-message ${message.role}${message.isError ? " chat-message-error" : ""}`}
              key={`${message.role}-${index}`}
            >
              <div className="chat-message-label">{message.role === "user" ? "You" : "DevPilot"}</div>
              {message.role === "assistant" ? (
                <div className="chat-markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                </div>
              ) : (
                <div className="chat-user-text">{message.content}</div>
              )}
              {message.role === "assistant" && Array.isArray(message.sources) && message.sources.length > 0 && (
                <div className="chat-sources">
                  <span>Sources</span>
                  <ul>
                    {message.sources.map((source, sourceIndex) => (
                      <li key={`${source}-${sourceIndex}`}>{source}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
          {loading && (
            <div className="chat-loading">
              <span />
              <span />
              <span />
              <em>DevPilot is thinking</em>
            </div>
          )}
          {error && <div className="chat-request-error">{error}</div>}
        </div>
        {showScrollToLatest && (
          <button type="button" className="chat-scroll-latest" onClick={scrollToLatest}>
            Jump to latest
          </button>
        )}

        <form className="chat-composer" onSubmit={submitQuestion}>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about this repository..."
            rows={1}
            aria-label="Message"
          />
          <button type="submit" disabled={!question.trim() || loading || repoId === null || repoId === undefined || !/^[1-9]\d*$/.test(String(repoId))}>
            Send
          </button>
        </form>
      </div>
    </section>
  );
}

export default RepositoryChat;
