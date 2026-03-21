import { For } from "solid-js";
import type { Tool, Category } from "../lib/tauri";

interface Props {
  tools: Tool[];
  selectedId: string;
  onSelect: (id: string) => void;
  categories: Category[];
}

const toolIcons: Record<string, string> = {
  ghostty: "Terminal",
  tmux: "Multiplexer",
  neovim: "Editor",
  lazyvim: "IDE",
  lazygit: "Git",
  devshortcutcoach: "This App",
};

export default function ToolSidebar(props: Props) {
  const displayOrder = ["ghostty", "tmux", "neovim", "lazyvim", "lazygit", "devshortcutcoach"];
  const sortedTools = () => {
    const toolMap = new Map(props.tools.map(t => [t.id, t]));
    return displayOrder.filter(id => toolMap.has(id)).map(id => toolMap.get(id)!);
  };

  return (
    <div
      class="w-48 flex-shrink-0 border-r overflow-y-auto flex flex-col"
      style={{ "border-color": "var(--border)", background: "var(--bg-secondary)" }}
    >
      {/* Tool list */}
      <div class="p-2 space-y-1">
        <div class="px-2 py-1 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Tools
        </div>
        <For each={sortedTools()}>
          {(tool) => (
            <button
              onClick={() => props.onSelect(tool.id)}
              class={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors flex items-center gap-2 ${
                props.selectedId === tool.id
                  ? "bg-[#4263eb] text-white font-medium"
                  : "text-[#495057] hover:bg-[#e9ecef]"
              }`}
            >
              <span class="text-xs opacity-60">{toolIcons[tool.id] || "Tool"}</span>
              <span>{tool.name}</span>
            </button>
          )}
        </For>
      </div>

      {/* Category list for selected tool */}
      <div class="flex-1 p-2 border-t" style={{ "border-color": "var(--border)" }}>
        <div class="px-2 py-1 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
          Categories
        </div>
        <For each={props.categories}>
          {(cat) => (
            <a
              href={`#cat-${cat.id}`}
              class="block px-3 py-1.5 text-xs rounded transition-colors text-[#495057] hover:bg-[#e9ecef] truncate"
            >
              {cat.name}
            </a>
          )}
        </For>
      </div>
    </div>
  );
}
