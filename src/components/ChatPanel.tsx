import { Component, For, Show, createSignal, createEffect, onCleanup } from "solid-js";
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
  let inputRef: HTMLTextAreaElement | undefined;

  onCleanup(() => {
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

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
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
    <div class="flex flex-col h-full bg-gray-900 border-l border-gray-700" style="width: 380px;">
      {/* Header */}
      <div class="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <h3 class="text-sm font-semibold text-gray-200">AI Assistant</h3>
        <div class="flex gap-2">
          <Show when={activeTab() === "chat"}>
            <button
              onClick={clearMessages}
              class="text-xs text-gray-400 hover:text-gray-200 px-2 py-1 rounded hover:bg-gray-700"
              title="Clear chat"
            >
              Clear
            </button>
          </Show>
          <button
            onClick={props.onClose}
            class="text-gray-400 hover:text-gray-200 px-2 py-1 rounded hover:bg-gray-700"
            title="Close (Esc)"
          >
            x
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div class="flex border-b border-gray-700">
        <button
          class={`flex-1 text-xs py-1.5 font-medium transition-colors ${
            activeTab() === "chat"
              ? "text-blue-400 border-b-2 border-blue-400"
              : "text-gray-500 hover:text-gray-300"
          }`}
          onClick={() => setActiveTab("chat")}
        >
          Chat
        </button>
        <button
          class={`flex-1 text-xs py-1.5 font-medium transition-colors ${
            activeTab() === "history"
              ? "text-blue-400 border-b-2 border-blue-400"
              : "text-gray-500 hover:text-gray-300"
          }`}
          onClick={() => setActiveTab("history")}
        >
          History
        </button>
      </div>

      {/* Chat Tab */}
      <Show when={activeTab() === "chat"}>
        {/* Messages */}
        <div class="flex-1 overflow-y-auto p-3 space-y-3">
          <Show when={messages().length === 0 && !streaming()}>
            <div class="text-gray-500 text-sm text-center mt-8">
              <p>Selected tool: ask questions about it</p>
              <p class="mt-2 text-xs">Ex: "How do I split panes?"</p>
            </div>
          </Show>

          <For each={messages()}>
            {(msg) => (
              <div class={`text-sm ${msg.role === "user" ? "text-blue-300" : "text-gray-200"}`}>
                <div class={`text-xs font-semibold mb-1 ${msg.role === "user" ? "text-blue-400" : "text-green-400"}`}>
                  {msg.role === "user" ? "You" : "AI"}
                </div>
                <div class="whitespace-pre-wrap break-words">{msg.content}</div>
              </div>
            )}
          </For>

          {/* Streaming response */}
          <Show when={streaming() && currentResponse()}>
            <div class="text-sm text-gray-200">
              <div class="text-xs font-semibold mb-1 text-green-400">AI</div>
              <div class="whitespace-pre-wrap break-words">{currentResponse()}</div>
              <span class="inline-block w-2 h-4 bg-green-400 animate-pulse ml-0.5" />
            </div>
          </Show>

          {/* Loading */}
          <Show when={streaming() && !currentResponse()}>
            <div class="text-sm text-gray-400 flex items-center gap-2">
              <div class="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Thinking...
            </div>
          </Show>

          {/* Error */}
          <Show when={error()}>
            <div class="text-sm text-red-400 bg-red-900/30 rounded p-2">
              {error()}
            </div>
          </Show>
        </div>

        {/* Input */}
        <div class="border-t border-gray-700 p-3">
          <div class="flex gap-2">
            <textarea
              ref={inputRef}
              value={input()}
              onInput={(e) => setInput(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a question... (Enter to send)"
              class="flex-1 bg-gray-800 text-gray-200 text-sm rounded px-3 py-2 resize-none border border-gray-600 focus:border-blue-500 focus:outline-none"
              rows={2}
              disabled={streaming()}
            />
            <button
              onClick={handleSubmit}
              disabled={streaming() || !input().trim()}
              class="px-3 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm rounded font-medium transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      </Show>

      {/* History Tab */}
      <Show when={activeTab() === "history"}>
        <div class="flex-1 overflow-y-auto p-3">
          <Show when={history().length === 0}>
            <div class="text-gray-500 text-sm text-center mt-8">
              No history yet
            </div>
          </Show>

          <For each={history()}>
            {(entry) => (
              <div class="border-b border-gray-700 py-2">
                <div
                  class="cursor-pointer hover:bg-gray-800 rounded px-2 py-1"
                  onClick={() => setExpandedId(expandedId() === entry.id ? null : entry.id)}
                >
                  <div class="flex justify-between items-start">
                    <span class="text-sm font-medium text-gray-200">
                      {entry.summary || entry.question.slice(0, 30)}
                    </span>
                    <span class="text-xs text-gray-500 ml-2 whitespace-nowrap">
                      {formatDate(entry.created_at)}
                    </span>
                  </div>
                </div>

                <Show when={expandedId() === entry.id}>
                  <div class="mt-2 px-2 space-y-2">
                    <div class="text-xs text-blue-400">Question:</div>
                    <div class="text-sm text-gray-300">{entry.question}</div>
                    <div class="text-xs text-green-400">Answer:</div>
                    <div class="text-sm text-gray-200 whitespace-pre-wrap">{entry.answer}</div>
                    <div class="flex gap-2 mt-2">
                      <button
                        class="text-xs text-blue-400 hover:text-blue-300"
                        onClick={() => handleReask(entry.question)}
                      >
                        Re-ask
                      </button>
                      <button
                        class="text-xs text-red-400 hover:text-red-300"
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
