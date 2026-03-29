import { createSignal } from "solid-js";
import { api, type AppConfig } from "../lib/tauri";

const defaultConfig: AppConfig = {
  general: { language: "ja", theme: "dark" },
  context: { capture_lines: 50 },
  cheatsheet: { exclude_mastered: false, mastery_threshold: 0.8 },
  llm: { api_key: null, model: "claude-sonnet-4-20250514" },
};

const [config, setConfig] = createSignal<AppConfig>(defaultConfig);
const [showSettings, setShowSettings] = createSignal(false);

export function useSettings() {
  const loadConfig = async () => {
    try { setConfig(await api.getConfig()); } catch {}
  };
  const updateConfig = async (c: AppConfig) => {
    try { await api.saveConfig(c); setConfig(c); } catch {}
  };
  const toggleSettings = () => setShowSettings(!showSettings());
  return { config, showSettings, loadConfig, updateConfig, toggleSettings, setShowSettings };
}
