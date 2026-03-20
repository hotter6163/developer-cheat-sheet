import { For } from "solid-js";
import type { Tool } from "../lib/tauri";

interface Props {
  tools: Tool[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function ToolTabs(props: Props) {
  const displayOrder = ["ghostty", "tmux", "neovim", "lazyvim", "lazygit"];
  const sortedTools = () => {
    const toolMap = new Map(props.tools.map(t => [t.id, t]));
    return displayOrder.filter(id => toolMap.has(id)).map(id => toolMap.get(id)!);
  };

  return (
    <div class="flex px-2 py-1 gap-1 overflow-x-auto" style={{ background: "var(--bg-primary)", "border-bottom": "1px solid var(--border)" }}>
      <For each={sortedTools()}>
        {(tool) => (
          <button
            onClick={() => props.onSelect(tool.id)}
            class="px-3 py-1 text-xs rounded transition-colors whitespace-nowrap"
            style={{
              background: props.selectedId === tool.id ? "var(--accent)" : "transparent",
              color: props.selectedId === tool.id ? "var(--bg-primary)" : "var(--text-muted)",
              "font-weight": props.selectedId === tool.id ? "600" : "400",
            }}
          >
            {tool.name}
          </button>
        )}
      </For>
    </div>
  );
}
