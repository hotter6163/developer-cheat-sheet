import { createSignal, Show } from "solid-js";
import type { AppConfig } from "../lib/tauri";

interface Props {
  config: AppConfig;
  show: boolean;
  onSave: (config: AppConfig) => void;
  onClose: () => void;
}

export default function SettingsPanel(props: Props) {
  const [localConfig, setLocalConfig] = createSignal<AppConfig>(props.config);

  const handleSave = () => {
    props.onSave(localConfig());
    props.onClose();
  };

  return (
    <Show when={props.show}>
      <div class="absolute inset-0 z-50 flex flex-col" style={{ background: "var(--bg-primary)" }}>
        <div class="flex items-center px-3 py-2 border-b" style={{ "border-color": "var(--border)", background: "var(--bg-secondary)" }}>
          <button onClick={props.onClose} class="p-1 rounded hover:bg-[#e9ecef] transition-colors" style={{ color: "var(--text-secondary)" }}>
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span class="text-sm font-semibold ml-1" style={{ color: "var(--text-primary)" }}>Settings</span>
        </div>
        <div class="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <h3 class="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Display</h3>
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={localConfig().cheatsheet.exclude_mastered}
                onChange={(e) => setLocalConfig(c => ({
                  ...c,
                  cheatsheet: { ...c.cheatsheet, exclude_mastered: (e.target as HTMLInputElement).checked }
                }))}
                class="rounded"
              />
              <span class="text-sm" style={{ color: "var(--text-primary)" }}>Hide mastered shortcuts</span>
            </label>
          </div>
          <div>
            <h3 class="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>LLM</h3>
            <div class="space-y-3">
              <div>
                <label class="block text-xs mb-1" style={{ color: "var(--text-muted)" }}>API Key</label>
                <input
                  type="password"
                  value={localConfig().llm.api_key ?? ""}
                  onInput={(e) => setLocalConfig(c => ({
                    ...c,
                    llm: { ...c.llm, api_key: (e.target as HTMLInputElement).value || null }
                  }))}
                  placeholder="sk-ant-..."
                  class="w-full px-2 py-1.5 text-sm rounded border"
                  style={{ background: "var(--bg-primary)", color: "var(--text-primary)", "border-color": "var(--border)" }}
                />
              </div>
              <div>
                <label class="block text-xs mb-1" style={{ color: "var(--text-muted)" }}>Model</label>
                <select
                  value={localConfig().llm.model}
                  onChange={(e) => setLocalConfig(c => ({
                    ...c,
                    llm: { ...c.llm, model: (e.target as HTMLSelectElement).value }
                  }))}
                  class="w-full px-2 py-1.5 text-sm rounded border"
                  style={{ background: "var(--bg-primary)", color: "var(--text-primary)", "border-color": "var(--border)" }}
                >
                  <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
                  <option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option>
                </select>
              </div>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-2 px-4 py-3 border-t" style={{ "border-color": "var(--border)", background: "var(--bg-secondary)" }}>
          <button onClick={props.onClose} class="px-4 py-1.5 text-sm rounded hover:bg-[#e9ecef] transition-colors" style={{ color: "var(--text-muted)" }}>Cancel</button>
          <button onClick={handleSave} class="px-4 py-1.5 text-sm rounded font-semibold" style={{ background: "var(--accent)", color: "var(--bg-primary)" }}>Save</button>
        </div>
      </div>
    </Show>
  );
}
