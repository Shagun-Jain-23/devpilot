import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./RepositoryChat.css";

const API_ROOT = "http://localhost:5000";

function draftConversation(repoKey) {
  return {
    key: "draft",
    serverId: null,
    title: "New conversation",
    messages: [],
    messagesLoaded: true,
    repoKey,
  };
}

function RepositoryChat({ repository, repoId }) {
  const repoKey = String(repoId ?? "");
  const [conversations, setConversations] = useState(() => [draftConversation(repoKey)]);
  const [activeKey, setActiveKey] = useState("draft");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [submittingKeys, setSubmittingKeys] = useState({});
  const messagesContainer = useRef(null);
  const nearBottomRef = useRef(true);
  const previousActiveKeyRef = useRef(activeKey);
  const [showScrollToLatest, setShowScrollToLatest] = useState(false);
  const listRequest = useRef(null);
  const messageRequests = useRef({});
  const askRequests = useRef({});
  const submittingRef = useRef(new Set());

  const activeConversation = conversations.find((conversation) => conversation.key === activeKey)
    || conversations[0]
    || draftConversation(repoKey);

  function scrollToLatest() {
    const container = messagesContainer.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
    nearBottomRef.current = true;
    setShowScrollToLatest(false);
  }

  useEffect(() => {
    const activeConversationChanged = previousActiveKeyRef.current !== activeKey;
    previousActiveKeyRef.current = activeKey;
    const frame = requestAnimationFrame(() => {
      if (activeConversationChanged || nearBottomRef.current) scrollToLatest();
    });
    return () => cancelAnimationFrame(frame);
  }, [activeConversation?.messages, activeKey]);

  function handleMessagesScroll() {
    const container = messagesContainer.current;
    if (!container) return;
    const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 80;
    nearBottomRef.current = atBottom;
    setShowScrollToLatest(!atBottom);
  }

  function updateConversation(key, updater) {
    setConversations((current) => current.map((conversation) =>
      conversation.key === key ? updater(conversation) : conversation
    ));
  }

  async function readJson(url, options = {}) {
    const response = await fetch(url, { credentials: "include", ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Request failed.");
    return data;
  }

  const loadConversationList = useCallback(async (targetRepoId, selectInitial = false) => {
    listRequest.current?.abort();
    const controller = new AbortController();
    listRequest.current = controller;
    setListLoading(true);
    setListError("");

    try {
      const data = await readJson(
        `${API_ROOT}/api/rag/conversations/${encodeURIComponent(targetRepoId)}`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || String(targetRepoId) !== repoKey) return;
      const summaries = (Array.isArray(data) ? data : []).sort((left, right) => {
        const leftTime = new Date(left.updatedAt || left.createdAt || 0).getTime();
        const rightTime = new Date(right.updatedAt || right.createdAt || 0).getTime();
        return rightTime - leftTime;
      });
      setConversations((current) => {
        const draft = current.find((conversation) => conversation.key === "draft")
          || draftConversation(targetRepoId);
        const existing = new Map(current.filter((conversation) => conversation.key !== "draft")
          .map((conversation) => [conversation.key, conversation]));

        const nextServers = summaries.map((summary) => {
          const key = String(summary._id);
          const previous = existing.get(key);
          return {
            key,
            serverId: key,
            title: summary.title || "Conversation",
            messages: previous?.messages || [],
            messagesLoaded: previous?.messagesLoaded || false,
            repoKey: String(targetRepoId),
            updatedAt: summary.updatedAt,
          };
        });

        if (selectInitial) {
          const savedKey = sessionStorage.getItem(`devpilot-chat-active:${targetRepoId}`);
          const savedExists = savedKey === "draft"
            ? true
            : nextServers.some((conversation) => conversation.key === savedKey);
          setActiveKey(savedExists ? savedKey : (nextServers[0]?.key || "draft"));
        }
        return [draft, ...nextServers];
      });
    } catch (err) {
      if (!controller.signal.aborted) setListError(err.message || "Failed to load conversations.");
    } finally {
      if (!controller.signal.aborted) setListLoading(false);
    }
  }, [repoKey]);

  useEffect(() => {
    Object.values(messageRequests.current).forEach((controller) => controller.abort());
    Object.values(askRequests.current).forEach((controller) => controller.abort());
    messageRequests.current = {};
    askRequests.current = {};
    submittingRef.current.clear();
    setSubmittingKeys({});
    setQuestion("");
    setError("");
    setConversations([draftConversation(repoKey)]);
    setActiveKey("draft");

    if (repoId === null || repoId === undefined || !/^[1-9]\d*$/.test(String(repoId))) {
      setListError("This repository's GitHub ID is unavailable.");
      return undefined;
    }
    loadConversationList(repoId, true);
    return () => {
      listRequest.current?.abort();
      Object.values(messageRequests.current).forEach((controller) => controller.abort());
      Object.values(askRequests.current).forEach((controller) => controller.abort());
    };
  }, [repoId, repoKey, loadConversationList]);

  useEffect(() => {
    if (!repoKey) return;
    sessionStorage.setItem(`devpilot-chat-active:${repoKey}`, activeKey);

    const conversation = conversations.find((item) => item.key === activeKey);
    if (!conversation?.serverId || conversation.messagesLoaded) {
      setMessagesLoading(false);
      return undefined;
    }

    messageRequests.current[activeKey]?.abort();
    const controller = new AbortController();
    messageRequests.current[activeKey] = controller;
    setMessagesLoading(true);
    setError("");
    readJson(
      `${API_ROOT}/api/rag/conversations/${encodeURIComponent(repoKey)}/${encodeURIComponent(conversation.serverId)}/messages`,
      { signal: controller.signal }
    )
      .then((data) => {
        if (controller.signal.aborted) return;
        updateConversation(activeKey, (current) => ({
          ...current,
          messages: (Array.isArray(data) ? data : []).map((message) => ({
            role: message.role,
            content: message.content,
            sources: Array.isArray(message.sources) ? message.sources : [],
          })),
          messagesLoaded: true,
        }));
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message || "Failed to load conversation messages.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setMessagesLoading(false);
      });
    return () => controller.abort();
  }, [activeKey, repoKey, conversations]);

  function startConversation() {
    setConversations((current) => [
      draftConversation(repoKey),
      ...current.filter((conversation) => conversation.key !== "draft"),
    ]);
    setActiveKey("draft");
    setQuestion("");
    setError("");
  }

  async function submitQuestion(event) {
    event?.preventDefault();
    const text = question.trim();
    if (!text || submittingRef.current.has(activeKey)) return;
    if (repoId === null || repoId === undefined || !/^[1-9]\d*$/.test(String(repoId))) {
      setError("This repository's GitHub ID is unavailable.");
      return;
    }

    const requestKey = activeKey;
    const requestRepoKey = repoKey;
    const conversationId = activeConversation.serverId;
    submittingRef.current.add(requestKey);
    setSubmittingKeys((current) => ({ ...current, [requestKey]: true }));
    setError("");
    setQuestion("");
    updateConversation(requestKey, (conversation) => ({
      ...conversation,
      title: conversation.messages.length === 0
        ? text.slice(0, 34) + (text.length > 34 ? "..." : "")
        : conversation.title,
      messages: [...conversation.messages, { role: "user", content: text }],
    }));

    const controller = new AbortController();
    askRequests.current[requestKey] = controller;
    try {
      const body = { question: text, repoId: String(repoId) };
      if (conversationId) body.conversationId = conversationId;
      const data = await readJson(`${API_ROOT}/api/rag/ask`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (controller.signal.aborted || String(repoId) !== requestRepoKey) return;

      const returnedConversationId = data.conversationId ? String(data.conversationId) : conversationId;
      if (!returnedConversationId) {
        throw new Error("The server did not return a conversation ID.");
      }

      setConversations((current) => {
        const currentConversation = current.find((conversation) => conversation.key === requestKey);
        if (!currentConversation) return current;
        const assistantMessage = {
          role: "assistant",
          content: data.answer || "No answer was returned.",
          sources: Array.isArray(data.sources) ? data.sources : [],
        };
        const nextConversation = {
          ...currentConversation,
          key: returnedConversationId,
          serverId: returnedConversationId,
          messages: [...currentConversation.messages, assistantMessage],
          messagesLoaded: true,
          repoKey: requestRepoKey,
        };
        return [
          nextConversation,
          ...current
            .filter((conversation) => conversation.key !== requestKey && conversation.key !== returnedConversationId)
            .filter((conversation) => conversation.key !== "draft" || requestKey !== "draft"),
        ];
      });
      setActiveKey(returnedConversationId);
      await loadConversationList(requestRepoKey, false);
    } catch (err) {
      if (controller.signal.aborted) return;
      const message = err.message || "Unable to answer the question.";
      setError(message);
      updateConversation(requestKey, (conversation) => ({
        ...conversation,
        messages: [
          ...conversation.messages,
          { role: "assistant", content: `Sorry, I couldn't complete that request. ${message}`, isError: true },
        ],
      }));
    } finally {
      if (askRequests.current[requestKey] === controller) delete askRequests.current[requestKey];
      submittingRef.current.delete(requestKey);
      setSubmittingKeys((current) => {
        const next = { ...current };
        delete next[requestKey];
        return next;
      });
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitQuestion();
    }
  }

  const submitting = Boolean(submittingKeys[activeKey]);
  const repoValid = repoId !== null && repoId !== undefined && /^[1-9]\d*$/.test(String(repoId));

  return (
    <section className="repository-chat" role="tabpanel" aria-label="Repository chat">
      <aside className="chat-conversations" aria-label="Conversations">
        <div className="chat-conversations-header">
          <h2>Conversations</h2>
          <button type="button" onClick={startConversation}>New</button>
        </div>
        {listLoading && <div className="chat-list-status">Loading conversations...</div>}
        {listError && <div className="chat-list-status chat-request-error">{listError}</div>}
        <div className="chat-conversation-list">
          {conversations.map((conversation) => (
            <button
              type="button"
              key={conversation.key}
              className={conversation.key === activeKey ? "active" : ""}
              onClick={() => {
                askRequests.current[activeKey]?.abort();
                setActiveKey(conversation.key);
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
          {messagesLoading && <div className="chat-list-status">Loading messages...</div>}
          {!messagesLoading && activeConversation.messages.length === 0 && (
            <div className="chat-empty">
              <strong>{activeConversation.key === "draft" ? "Explore this repository" : "Empty conversation"}</strong>
              <p>{activeConversation.key === "draft"
                ? "Ask about architecture, authentication, setup, or specific files."
                : "This conversation has no messages yet."}</p>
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
          {submitting && (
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
          <button type="submit" disabled={!question.trim() || submitting || !repoValid}>
            Send
          </button>
        </form>
      </div>
    </section>
  );
}

export default RepositoryChat;
