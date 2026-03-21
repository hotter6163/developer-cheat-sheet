import { createSignal } from "solid-js";
import { api, type Tool, type Category, type Shortcut } from "../lib/tauri";

const [tools, setTools] = createSignal<Tool[]>([]);
const [selectedToolId, setSelectedToolId] = createSignal("");
const [categories, setCategories] = createSignal<Category[]>([]);
const [shortcuts, setShortcuts] = createSignal<Shortcut[]>([]);
const [searchQuery, setSearchQuery] = createSignal("");
const [loadingShortcuts, setLoadingShortcuts] = createSignal(false);

const FALLBACK_TOOLS: Tool[] = [
  { id: "ghostty", name: "ghostty" },
  { id: "tmux", name: "tmux" },
  { id: "neovim", name: "neovim" },
  { id: "lazyvim", name: "lazyvim" },
  { id: "lazygit", name: "lazygit" },
];

export function useShortcuts() {
  const loadTools = async () => {
    try {
      const t = await api.getTools();
      setTools(t.length > 0 ? t : FALLBACK_TOOLS);
    } catch {
      setTools(FALLBACK_TOOLS);
    }
  };

  const selectTool = async (toolId: string) => {
    setSelectedToolId(toolId);
    setSearchQuery("");
    setLoadingShortcuts(true);
    try {
      const [cats, sc] = await Promise.all([
        api.getCategories(toolId),
        api.getShortcuts(toolId),
      ]);
      setCategories(cats);
      setShortcuts(sc);
      // Fire-and-forget: record that these shortcuts were shown
      const ids = sc.map((s) => s.id);
      if (ids.length > 0) {
        api.recordShownBatch(ids).catch(() => {});
      }
    } catch {
      setCategories([]);
      setShortcuts([]);
    } finally {
      setLoadingShortcuts(false);
    }
  };

  const search = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      if (selectedToolId()) {
        try { setShortcuts(await api.getShortcuts(selectedToolId())); } catch {}
      }
      return;
    }
    try {
      const results = await api.searchShortcuts(query, selectedToolId() || undefined);
      setShortcuts(results);
    } catch {}
  };

  return { tools, selectedToolId, categories, shortcuts, searchQuery, loadingShortcuts, loadTools, selectTool, search };
}
