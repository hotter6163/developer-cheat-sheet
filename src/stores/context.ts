import { createSignal } from "solid-js";
import { api, type TerminalContext } from "../lib/tauri";

const [context, setContext] = createSignal<TerminalContext | null>(null);
const [detectedToolId, setDetectedToolId] = createSignal<string>("tmux");
const [loading, setLoading] = createSignal(false);

export function useContext() {
  const fetchContext = async () => {
    setLoading(true);
    try {
      const ctx = await api.getContext();
      setContext(ctx);
      setDetectedToolId(ctx.tool_id);
    } catch {
      console.warn("Context detection unavailable");
    } finally {
      setLoading(false);
    }
  };
  return { context, detectedToolId, loading, fetchContext };
}
