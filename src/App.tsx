import { createSignal, onMount, onCleanup } from "solid-js";
import { getCurrentWindow } from "@tauri-apps/api/window";
import SearchBar from "./components/SearchBar";
import ContextBanner from "./components/ContextBanner";
import ToolSidebar from "./components/ToolSidebar";
import ShortcutGrid from "./components/ShortcutGrid";
import SettingsPanel from "./components/SettingsPanel";
import KeybindHelp from "./components/KeybindHelp";
import ChatPanel from "./components/ChatPanel";
import { useContext } from "./stores/context";
import { useShortcuts } from "./stores/shortcuts";
import { useSettings } from "./stores/settings";
import { createVimKeyHandler } from "./lib/vim-keys";

const DISPLAY_ORDER = ["ghostty", "tmux", "neovim", "lazyvim", "lazygit", "devshortcutcoach"];

export default function App() {
  const { context, detectedToolId, loading: ctxLoading, fetchContext } = useContext();
  const { tools, selectedToolId, categories, shortcuts, loadingShortcuts, loadTools, selectTool, search } = useShortcuts();
  const { config, showSettings, loadConfig, updateConfig, toggleSettings, setShowSettings } = useSettings();

  const [showHelp, setShowHelp] = createSignal(false);
  const [showChat, setShowChat] = createSignal(false);
  const [pendingKey, setPendingKey] = createSignal("");

  // Scrollable container ref
  let scrollContainer: HTMLDivElement | undefined;

  // Compute sorted tool IDs matching sidebar display order
  const sortedToolIds = () => {
    const available = new Set(tools().map(t => t.id));
    return DISPLAY_ORDER.filter(id => available.has(id));
  };

  const vimHandler = createVimKeyHandler((action) => {
    switch (action.type) {
      case "toolSelect": {
        const ids = sortedToolIds();
        if (action.index < ids.length) {
          selectTool(ids[action.index]);
        }
        break;
      }
      case "toolNext": {
        const ids = sortedToolIds();
        const cur = ids.indexOf(selectedToolId());
        if (cur >= 0 && cur < ids.length - 1) {
          selectTool(ids[cur + 1]);
        } else if (ids.length > 0) {
          selectTool(ids[0]);
        }
        break;
      }
      case "toolPrev": {
        const ids = sortedToolIds();
        const cur = ids.indexOf(selectedToolId());
        if (cur > 0) {
          selectTool(ids[cur - 1]);
        } else if (ids.length > 0) {
          selectTool(ids[ids.length - 1]);
        }
        break;
      }
      case "scrollDown": {
        scrollContainer?.scrollBy({ top: 200, behavior: "smooth" });
        break;
      }
      case "scrollUp": {
        scrollContainer?.scrollBy({ top: -200, behavior: "smooth" });
        break;
      }
      case "scrollTop": {
        scrollContainer?.scrollTo({ top: 0, behavior: "smooth" });
        break;
      }
      case "scrollBottom": {
        scrollContainer?.scrollTo({ top: scrollContainer.scrollHeight, behavior: "smooth" });
        break;
      }
      case "categoryNext":
      case "categoryPrev": {
        if (!scrollContainer) break;
        const headers = Array.from(scrollContainer.querySelectorAll("[data-category-id]"));
        if (headers.length === 0) break;

        const containerRect = scrollContainer.getBoundingClientRect();
        const scrollTop = scrollContainer.scrollTop;

        if (action.type === "categoryNext") {
          // Find the first category header below the current visible area top + small offset
          const target = headers.find(el => {
            const rect = el.getBoundingClientRect();
            return rect.top > containerRect.top + 10;
          });
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        } else {
          // Find the last category header above the current visible area top
          const reversed = [...headers].reverse();
          const target = reversed.find(el => {
            const rect = el.getBoundingClientRect();
            return rect.top < containerRect.top - 10;
          });
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
        break;
      }
      case "searchFocus": {
        const input = document.querySelector<HTMLInputElement>("input[type='text']");
        input?.focus();
        break;
      }
      case "searchBlur": {
        const input = document.querySelector<HTMLInputElement>("input[type='text']");
        if (input) {
          input.value = "";
          input.blur();
          search("");
        }
        break;
      }
      case "settingsToggle": {
        toggleSettings();
        break;
      }
      case "chatToggle": {
        setShowChat(prev => !prev);
        break;
      }
      case "quit": {
        if (showChat()) {
          setShowChat(false);
        } else if (showHelp()) {
          setShowHelp(false);
        } else if (showSettings()) {
          setShowSettings(false);
        } else {
          (async () => {
            try {
              await getCurrentWindow().hide();
            } catch {
              try {
                await getCurrentWindow().close();
              } catch (err) {
                console.error("Failed to close window:", err);
              }
            }
          })();
        }
        break;
      }
      case "help": {
        setShowHelp(prev => !prev);
        break;
      }
    }
  });

  vimHandler.onPendingKeyChange(setPendingKey);

  onMount(async () => {
    await Promise.all([loadTools(), fetchContext(), loadConfig()]);
    const toolId = detectedToolId();
    if (toolId && tools().some(t => t.id === toolId)) {
      selectTool(toolId);
    } else if (tools().length > 0) {
      selectTool(tools()[0].id);
    }
  });

  const globalKeyDown = (e: KeyboardEvent) => vimHandler.handleKeyDown(e);
  onMount(() => window.addEventListener("keydown", globalKeyDown));
  onCleanup(() => {
    window.removeEventListener("keydown", globalKeyDown);
    vimHandler.cleanup();
  });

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
        <div ref={scrollContainer} class="flex-1 overflow-y-auto">
          <ShortcutGrid
            categories={categories()}
            shortcuts={shortcuts()}
            loading={loadingShortcuts()}
          />
        </div>

        {/* Chat panel */}
        {showChat() && (
          <ChatPanel
            toolId={selectedToolId()}
            onClose={() => setShowChat(false)}
          />
        )}
      </div>

      <SettingsPanel
        config={config()}
        show={showSettings()}
        onSave={updateConfig}
        onClose={() => setShowSettings(false)}
      />

      <KeybindHelp
        show={showHelp()}
        onClose={() => setShowHelp(false)}
      />

      {/* Footer */}
      <div class="px-4 py-1.5 text-xs flex-shrink-0 border-t flex justify-between" style={{ "border-color": "var(--border)", color: "var(--text-muted)", background: "var(--bg-secondary)" }}>
        <span>
          <span class="keycap text-[10px]">?</span> help | <span class="keycap text-[10px]">/</span> search | <span class="keycap text-[10px]">a</span> AI chat | <span class="keycap text-[10px]">Esc</span> close
        </span>
        <div class="flex items-center gap-3">
          {pendingKey() && (
            <span class="font-mono text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--accent)", color: "#ffffff", opacity: 0.8 }}>
              {pendingKey()}_
            </span>
          )}
          <span>{shortcuts().length} shortcuts loaded</span>
        </div>
      </div>
    </div>
  );
}
