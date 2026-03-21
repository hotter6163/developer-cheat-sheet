import { onMount, onCleanup } from "solid-js";
import { getCurrentWindow } from "@tauri-apps/api/window";
import SearchBar from "./components/SearchBar";
import ContextBanner from "./components/ContextBanner";
import ToolTabs from "./components/ToolTabs";
import ShortcutList from "./components/ShortcutList";
import SettingsPanel from "./components/SettingsPanel";
import { useContext } from "./stores/context";
import { useShortcuts } from "./stores/shortcuts";
import { useSettings } from "./stores/settings";

export default function App() {
  const { context, detectedToolId, loading: ctxLoading, fetchContext } = useContext();
  const { tools, selectedToolId, categories, shortcuts, loadingShortcuts, loadTools, selectTool, search } = useShortcuts();
  const { config, showSettings, loadConfig, updateConfig, toggleSettings, setShowSettings } = useSettings();

  onMount(async () => {
    await Promise.all([loadTools(), fetchContext(), loadConfig()]);
    const toolId = detectedToolId();
    if (toolId && tools().some(t => t.id === toolId)) {
      selectTool(toolId);
    } else if (tools().length > 0) {
      selectTool(tools()[0].id);
    }
  });

  const handleKeyDown = async (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      if (showSettings()) {
        setShowSettings(false);
      } else {
        try {
          await getCurrentWindow().hide();
        } catch {
          try {
            await getCurrentWindow().close();
          } catch (err) {
            console.error("Failed to close window:", err);
          }
        }
      }
    }
  };

  // Register global keydown on window (not just the div)
  const globalKeyDown = (e: KeyboardEvent) => handleKeyDown(e);
  onMount(() => window.addEventListener("keydown", globalKeyDown));
  onCleanup(() => window.removeEventListener("keydown", globalKeyDown));

  return (
    <div
      class="h-screen flex flex-col overflow-hidden relative"
      style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}
    >
      {/* Draggable titlebar area */}
      <div data-tauri-drag-region class="h-6 flex-shrink-0" style={{ background: "var(--bg-secondary)" }} />

      <SearchBar
        detectedTool={detectedToolId()}
        onSearch={search}
        onSettingsClick={toggleSettings}
      />
      <ContextBanner context={context()} loading={ctxLoading()} />
      <ToolTabs
        tools={tools()}
        selectedId={selectedToolId()}
        onSelect={selectTool}
      />
      <ShortcutList
        categories={categories()}
        shortcuts={shortcuts()}
        loading={loadingShortcuts()}
      />
      <SettingsPanel
        config={config()}
        show={showSettings()}
        onSave={updateConfig}
        onClose={() => setShowSettings(false)}
      />

      {/* Footer */}
      <div class="px-3 py-1.5 text-xs flex-shrink-0 border-t" style={{ "border-color": "var(--border)", color: "var(--text-muted)", background: "var(--bg-secondary)" }}>
        Search to filter | Esc to close | {shortcuts().length} shortcuts
      </div>
    </div>
  );
}
