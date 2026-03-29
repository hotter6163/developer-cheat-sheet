import { invoke } from "@tauri-apps/api/core";

export interface Tool { id: string; name: string }
export interface Category { id: string; name: string; name_en: string | null; tool_id: string }
export interface Shortcut {
  id: number; tool_id: string; category_id: string | null;
  keys: string; keys_raw: string; action: string; action_en: string | null;
  description: string | null; context: string | null; difficulty: number;
  tags: string | null; source: string; times_shown: number | null; mastery: number | null;
}
export interface TerminalContext {
  active_tool: { type: string; [key: string]: any };
  tool_id: string;
  tmux_session: string | null;
  pane_content: string | null;
  cwd: string | null;
}
export interface ChatHistoryEntry {
  id: number;
  tool_id: string;
  question: string;
  answer: string;
  summary: string | null;
  created_at: string;
}

export interface AppConfig {
  general: { language: string; theme: string };
  context: { capture_lines: number };
  cheatsheet: { exclude_mastered: boolean; mastery_threshold: number };
  llm: { api_key: string | null; model: string };
}

export const api = {
  getContext: () => invoke<TerminalContext>("get_context"),
  getTools: () => invoke<Tool[]>("get_tools"),
  getCategories: (toolId: string) => invoke<Category[]>("get_categories", { toolId }),
  getShortcuts: (toolId: string) => invoke<Shortcut[]>("get_shortcuts", { toolId }),
  searchShortcuts: (query: string, toolId?: string) =>
    invoke<Shortcut[]>("search_shortcuts", { query, toolId }),
  recordShown: (shortcutId: number) => invoke<void>("record_shortcut_shown", { shortcutId }),
  recordShownBatch: (shortcutIds: number[]) => invoke<void>("record_shortcuts_shown", { shortcutIds }),
  getConfig: () => invoke<AppConfig>("get_config"),
  saveConfig: (config: AppConfig) => invoke<void>("save_config", { config }),
};
