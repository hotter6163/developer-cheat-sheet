import { Component, For, Show, createSignal, createEffect, onMount, onCleanup } from "solid-js";
import { invoke } from "@tauri-apps/api/core";
import { useLlm } from "../stores/llm";
import type { ChatHistoryEntry } from "../lib/tauri";

interface ChatPanelProps {
  toolId: string;
  onClose: () => void;
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) {
      return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
    } else if (days === 1) {
      return "昨日";
    } else if (days < 7) {
      return `${days}日前`;
    } else {
      return d.toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
    }
  } catch {
    return dateStr;
  }
}

const ChatPanel: Component<ChatPanelProps> = (props) => {
  const { messages, streaming, currentResponse, error, ask, clearMessages, cleanup } = useLlm();
  const [input, setInput] = createSignal("");
  const [activeTab, setActiveTab] = createSignal<"chat" | "history">("chat");
  const [history, setHistory] = createSignal<ChatHistoryEntry[]>([]);
  const [expandedId, setExpandedId] = createSignal<number | null>(null);
  const [selectedIdx, setSelectedIdx] = createSignal(0);
  let inputRef: HTMLTextAreaElement | undefined;
  let chatScrollRef: HTMLDivElement | undefined;
  let historyScrollRef: HTMLDivElement | undefined;

  // Vim-like key handler for ChatPanel
  const handleVimKey = (e: KeyboardEvent) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const isInputFocused = tag === "input" || tag === "textarea" || tag === "select";

    // In input mode, only handle Escape to blur
    if (isInputFocused) {
      if (e.key === "Escape") {
        (document.activeElement as HTMLElement)?.blur();
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Stop propagation so the main vim handler doesn't fire
    const handled = true;

    switch (e.key) {
      case "i": {
        // Enter insert mode: focus the textarea
        inputRef?.focus();
        e.preventDefault();
        break;
      }
      case "h": {
        // Switch to previous tab
        if (activeTab() === "history") setActiveTab("chat");
        e.preventDefault();
        break;
      }
      case "l": {
        // Switch to next tab
        if (activeTab() === "chat") setActiveTab("history");
        e.preventDefault();
        break;
      }
      case "j": {
        if (activeTab() === "history") {
          // Navigate down in history list
          setSelectedIdx(i => Math.min(i + 1, history().length - 1));
          scrollHistoryItemIntoView();
        } else {
          // Scroll chat messages down
          chatScrollRef?.scrollBy({ top: 100, behavior: "smooth" });
        }
        e.preventDefault();
        break;
      }
      case "k": {
        if (activeTab() === "history") {
          // Navigate up in history list
          setSelectedIdx(i => Math.max(i - 1, 0));
          scrollHistoryItemIntoView();
        } else {
          // Scroll chat messages up
          chatScrollRef?.scrollBy({ top: -100, behavior: "smooth" });
        }
        e.preventDefault();
        break;
      }
      case "G": {
        if (activeTab() === "history") {
          setSelectedIdx(Math.max(0, history().length - 1));
          scrollHistoryItemIntoView();
        } else {
          chatScrollRef?.scrollTo({ top: chatScrollRef.scrollHeight, behavior: "smooth" });
        }
        e.preventDefault();
        break;
      }
      case "Enter": {
        if (activeTab() === "history" && history().length > 0) {
          const entry = history()[selectedIdx()];
          if (entry) {
            setExpandedId(expandedId() === entry.id ? null : entry.id);
          }
        }
        e.preventDefault();
        break;
      }
      case "r": {
        if (activeTab() === "history" && history().length > 0) {
          const entry = history()[selectedIdx()];
          if (entry) handleReask(entry.question);
        }
        e.preventDefault();
        break;
      }
      case "d": {
        if (activeTab() === "history" && history().length > 0) {
          const entry = history()[selectedIdx()];
          if (entry) {
            handleDelete(entry.id);
            setSelectedIdx(i => Math.min(i, Math.max(0, history().length - 2)));
          }
        }
        e.preventDefault();
        break;
      }
      case "Escape":
      case "q": {
        props.onClose();
        e.preventDefault();
        break;
      }
      default:
        return; // Don't stop propagation for unhandled keys
    }

    e.stopPropagation();
  };

  const scrollHistoryItemIntoView = () => {
    requestAnimationFrame(() => {
      const el = historyScrollRef?.querySelector(`[data-history-idx="${selectedIdx()}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  };

  onMount(() => {
    window.addEventListener("keydown", handleVimKey, true); // capture phase
    inputRef?.focus();
  });

  onCleanup(() => {
    window.removeEventListener("keydown", handleVimKey, true);
    cleanup();
  });

  const loadHistory = async () => {
    try {
      const entries = await invoke<ChatHistoryEntry[]>("get_chat_history", {
        toolId: props.toolId,
        limit: 50,
      });
      setHistory(entries);
    } catch (e) {
      console.error("Failed to load history:", e);
    }
  };

  // Load history when switching to history tab
  createEffect(() => {
    if (activeTab() === "history") {
      loadHistory();
    }
  });

  const handleSubmit = async () => {
    const question = input().trim();
    if (!question || streaming()) return;
    setInput("");
    await ask(props.toolId, question);
  };

  let composing = false;

  const handleCompositionStart = () => { composing = true; };
  const handleCompositionEnd = () => { composing = false; };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && e.shiftKey && !composing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleReask = (question: string) => {
    setActiveTab("chat");
    ask(props.toolId, question);
  };

  const handleDelete = async (id: number) => {
    try {
      await invoke("delete_chat_history_entry", { id });
      loadHistory();
    } catch (e) {
      console.error("Failed to delete history entry:", e);
    }
  };

  return (
    <div class="flex flex-col h-full border-l" style={{ width: "380px", background: "var(--bg-secondary)", "border-color": "var(--border)" }}>
      {/* Header */}
      <div class="flex items-center justify-between px-3 py-2 border-b" style={{ "border-color": "var(--border)" }}>
        <h3 class="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>AI Assistant</h3>
        <div class="flex gap-2">
          <Show when={activeTab() === "chat"}>
            <button
              onClick={clearMessages}
              class="text-xs px-2 py-1 rounded transition-colors"
              style={{ color: "var(--text-muted)" }}
              title="Clear chat"
            >
              Clear
            </button>
          </Show>
          <button
            onClick={props.onClose}
            class="px-2 py-1 rounded transition-colors"
            style={{ color: "var(--text-muted)" }}
            title="Close (q)"
          >
            x
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div class="flex border-b" style={{ "border-color": "var(--border)" }}>
        <button
          class={`flex-1 text-xs py-1.5 font-medium transition-colors ${
            activeTab() === "chat"
              ? "border-b-2"
              : ""
          }`}
          style={{
            color: activeTab() === "chat" ? "var(--accent)" : "var(--text-muted)",
            "border-color": activeTab() === "chat" ? "var(--accent)" : "transparent",
          }}
          onClick={() => setActiveTab("chat")}
        >
          Chat
        </button>
        <button
          class={`flex-1 text-xs py-1.5 font-medium transition-colors ${
            activeTab() === "history"
              ? "border-b-2"
              : ""
          }`}
          style={{
            color: activeTab() === "history" ? "var(--accent)" : "var(--text-muted)",
            "border-color": activeTab() === "history" ? "var(--accent)" : "transparent",
          }}
          onClick={() => setActiveTab("history")}
        >
          History
        </button>
      </div>

      {/* Chat Tab */}
      <Show when={activeTab() === "chat"}>
        {/* Messages */}
        <div ref={chatScrollRef} class="flex-1 overflow-y-auto p-3 space-y-3">
          <Show when={messages().length === 0 && !streaming()}>
            <div class="text-sm text-center mt-8" style={{ color: "var(--text-muted)" }}>
              <p>Selected tool: ask questions about it</p>
              <p class="mt-2 text-xs">Ex: "How do I split panes?"</p>
              <p class="mt-3 text-xs" style={{ opacity: 0.6 }}>i: input | j/k: scroll | h/l: tabs | q: close</p>
            </div>
          </Show>

          <For each={messages()}>
            {(msg) => (
              <div class="text-sm" style={{ color: msg.role === "user" ? "var(--accent)" : "var(--text-primary)" }}>
                <div class="text-xs font-semibold mb-1" style={{ color: msg.role === "user" ? "var(--accent)" : "#2b8a3e" }}>
                  {msg.role === "user" ? "You" : "AI"}
                </div>
                <div class="whitespace-pre-wrap break-words">{msg.content}</div>
              </div>
            )}
          </For>

          {/* Streaming response */}
          <Show when={streaming() && currentResponse()}>
            <div class="text-sm" style={{ color: "var(--text-primary)" }}>
              <div class="text-xs font-semibold mb-1" style={{ color: "#2b8a3e" }}>AI</div>
              <div class="whitespace-pre-wrap break-words">{currentResponse()}</div>
              <span class="inline-block w-2 h-4 animate-pulse ml-0.5" style={{ background: "#2b8a3e" }} />
            </div>
          </Show>

          {/* Loading */}
          <Show when={streaming() && !currentResponse()}>
            <div class="text-sm flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
              <div class="w-2 h-2 rounded-full animate-pulse" style={{ background: "#2b8a3e" }} />
              Thinking...
            </div>
          </Show>

          {/* Error */}
          <Show when={error()}>
            <div class="text-sm rounded p-2" style={{ color: "#c92a2a", background: "rgba(201,42,42,0.08)" }}>
              {error()}
            </div>
          </Show>
        </div>

        {/* Input */}
        <div class="border-t p-3" style={{ "border-color": "var(--border)" }}>
          <div class="flex gap-2">
            <textarea
              ref={inputRef}
              value={input()}
              onInput={(e) => setInput(e.currentTarget.value)}
              onCompositionStart={handleCompositionStart}
              onCompositionEnd={handleCompositionEnd}
              onKeyDown={handleKeyDown}
              placeholder="Type a question... (Shift+Enter to send)"
              class="flex-1 text-sm rounded px-3 py-2 resize-none focus:outline-none"
              style={{
                background: "var(--bg-primary)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
              }}
              rows={2}
              disabled={streaming()}
            />
            <button
              onClick={handleSubmit}
              disabled={streaming() || !input().trim()}
              class="px-3 py-2 text-white text-sm rounded font-medium transition-colors disabled:opacity-40"
              style={{ background: streaming() || !input().trim() ? "var(--text-muted)" : "var(--accent)" }}
            >
              Send
            </button>
          </div>
        </div>
      </Show>

      {/* History Tab */}
      <Show when={activeTab() === "history"}>
        <div ref={historyScrollRef} class="flex-1 overflow-y-auto p-3">
          <Show when={history().length === 0}>
            <div class="text-sm text-center mt-8" style={{ color: "var(--text-muted)" }}>
              <p>No history yet</p>
              <p class="mt-2 text-xs" style={{ opacity: 0.6 }}>j/k: navigate | Enter: expand | r: re-ask | d: delete</p>
            </div>
          </Show>

          <For each={history()}>
            {(entry, idx) => (
              <div class="border-b py-2" style={{ "border-color": "var(--border)" }} data-history-idx={idx()}>
                <div
                  class="cursor-pointer rounded px-2 py-1"
                  style={{
                    background: selectedIdx() === idx() ? "var(--bg-tertiary)" : "transparent",
                    "box-shadow": selectedIdx() === idx() ? "inset 2px 0 0 var(--accent)" : "none",
                  }}
                  onClick={() => {
                    setSelectedIdx(idx());
                    setExpandedId(expandedId() === entry.id ? null : entry.id);
                  }}
                >
                  <div class="flex justify-between items-start">
                    <span class="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                      {entry.summary || entry.question.slice(0, 30)}
                    </span>
                    <span class="text-xs ml-2 whitespace-nowrap" style={{ color: "var(--text-muted)" }}>
                      {formatDate(entry.created_at)}
                    </span>
                  </div>
                </div>

                <Show when={expandedId() === entry.id}>
                  <div class="mt-2 px-2 space-y-2">
                    <div class="text-xs" style={{ color: "var(--accent)" }}>Question:</div>
                    <div class="text-sm" style={{ color: "var(--text-secondary)" }}>{entry.question}</div>
                    <div class="text-xs" style={{ color: "#2b8a3e" }}>Answer:</div>
                    <div class="text-sm whitespace-pre-wrap" style={{ color: "var(--text-primary)" }}>{entry.answer}</div>
                    <div class="flex gap-2 mt-2">
                      <button
                        class="text-xs transition-colors"
                        style={{ color: "var(--accent)" }}
                        onClick={() => handleReask(entry.question)}
                      >
                        Re-ask
                      </button>
                      <button
                        class="text-xs transition-colors"
                        style={{ color: "#c92a2a" }}
                        onClick={() => handleDelete(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </Show>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
};

export default ChatPanel;
