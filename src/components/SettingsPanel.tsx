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
            <h3 class="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Hotkey</h3>
            <div class="flex items-center gap-2">
              <span class="keycap">{"\u2318"}</span>
              <span class="keycap">{"\u21E7"}</span>
              <span class="keycap">K</span>
              <span class="text-xs" style={{ color: "var(--text-muted)" }}>(Change in Phase 2)</span>
            </div>
          </div>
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
          <div style={{ opacity: "0.5" }}>
            <h3 class="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>LLM (Phase 2)</h3>
            <span class="text-sm" style={{ color: "var(--text-muted)" }}>Coming in Phase 2</span>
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
