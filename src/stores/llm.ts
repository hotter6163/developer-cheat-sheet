import { createSignal } from "solid-js";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function useLlm() {
  const [messages, setMessages] = createSignal<ChatMessage[]>([]);
  const [streaming, setStreaming] = createSignal(false);
  const [currentResponse, setCurrentResponse] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  let unlistenChunk: UnlistenFn | null = null;
  let unlistenDone: UnlistenFn | null = null;
  let unlistenError: UnlistenFn | null = null;
  let lastQuestion = "";

  const setupListeners = async () => {
    // Clean up existing listeners
    await cleanup();

    unlistenChunk = await listen<{ text: string }>("llm-chunk", (event) => {
      setCurrentResponse((prev) => prev + event.payload.text);
    });

    unlistenDone = await listen<{ full_text: string; history_id?: number }>("llm-done", async (event) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: event.payload.full_text },
      ]);
      setCurrentResponse("");
      setStreaming(false);

      // Generate summary asynchronously (non-blocking)
      if (event.payload.history_id) {
        try {
          await invoke("generate_summary", {
            historyId: event.payload.history_id,
            question: lastQuestion,
          });
        } catch (e) {
          console.error("Summary generation failed:", e);
        }
      }
    });

    unlistenError = await listen<{ message: string }>("llm-error", (event) => {
      setError(event.payload.message);
      setStreaming(false);
      setCurrentResponse("");
    });
  };

  const cleanup = async () => {
    unlistenChunk?.();
    unlistenDone?.();
    unlistenError?.();
    unlistenChunk = null;
    unlistenDone = null;
    unlistenError = null;
  };

  const ask = async (toolId: string, question: string) => {
    setError(null);
    setStreaming(true);
    setCurrentResponse("");
    lastQuestion = question;
    setMessages((prev) => [...prev, { role: "user", content: question }]);

    await setupListeners();

    try {
      await invoke("ask_llm", { toolId, question });
    } catch (e: any) {
      setError(typeof e === "string" ? e : e.message || "Unknown error");
      setStreaming(false);
    }
  };

  const clearMessages = () => {
    setMessages([]);
    setCurrentResponse("");
    setError(null);
  };

  return {
    messages,
    streaming,
    currentResponse,
    error,
    ask,
    clearMessages,
    cleanup,
  };
}
