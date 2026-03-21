import { onMount, onCleanup } from "solid-js";
import { getCurrentWindow } from "@tauri-apps/api/window";
import SearchBar from "./components/SearchBar";
import ContextBanner from "./components/ContextBanner";
import ToolSidebar from "./components/ToolSidebar";
import ShortcutGrid from "./components/ShortcutGrid";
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

  const globalKeyDown = (e: KeyboardEvent) => handleKeyDown(e);
  onMount(() => window.addEventListener("keydown", globalKeyDown));
  onCleanup(() => window.removeEventListener("keydown", globalKeyDown));

  return (
    <div
      class="h-screen flex flex-col overflow-hidden relative"
      style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}
    >
      {/* Top bar: search + context */}
      <div class="flex-shrink-0">
        <SearchBar
          detectedTool={detectedToolId()}
          onSearch={search}
          onSettingsClick={toggleSettings}
        />
        <ContextBanner context={context()} loading={ctxLoading()} />
      </div>

      {/* Main area: sidebar + content */}
      <div class="flex flex-1 overflow-hidden">
        {/* Tool sidebar */}
        <ToolSidebar
          tools={tools()}
          selectedId={selectedToolId()}
          onSelect={selectTool}
          categories={categories()}
        />

        {/* Shortcut grid - fills remaining space */}
        <ShortcutGrid
          categories={categories()}
          shortcuts={shortcuts()}
          loading={loadingShortcuts()}
        />
      </div>

      <SettingsPanel
        config={config()}
        show={showSettings()}
        onSave={updateConfig}
        onClose={() => setShowSettings(false)}
      />

      {/* Footer */}
      <div class="px-4 py-1.5 text-xs flex-shrink-0 border-t flex justify-between" style={{ "border-color": "var(--border)", color: "var(--text-muted)", background: "var(--bg-secondary)" }}>
        <span>Search to filter | Esc to close</span>
        <span>{shortcuts().length} shortcuts loaded</span>
      </div>
    </div>
  );
}
