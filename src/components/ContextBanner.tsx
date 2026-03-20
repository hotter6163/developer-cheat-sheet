import type { TerminalContext } from "../lib/tauri";

interface Props {
  context: TerminalContext | null;
  loading: boolean;
}

export default function ContextBanner(props: Props) {
  const toolLabel = () => {
    if (props.loading) return "Detecting...";
    const ctx = props.context;
    if (!ctx) return "No context detected";
    const tool = ctx.active_tool;
    let label = tool.type;
    if (tool.type === "Neovim" && tool.mode) label += ` (${tool.mode})`;
    if (tool.type === "Lazygit" && tool.panel) label += ` > ${tool.panel}`;
    return label;
  };

  const details = () => {
    const ctx = props.context;
    if (!ctx) return "";
    const parts: string[] = [];
    if (ctx.cwd) parts.push(ctx.cwd.replace(/^\/Users\/\w+/, "~"));
    if (ctx.tmux_session) parts.push(`tmux: ${ctx.tmux_session}`);
    return parts.join(" | ");
  };

  return (
    <div class="px-4 py-1.5 text-xs flex items-center gap-2" style={{ color: "var(--text-muted)", background: "var(--bg-primary)", "border-bottom": "1px solid var(--border)" }}>
      <span style={{ color: "var(--text-secondary)" }}>Context:</span>
      <span style={{ color: "var(--accent)" }}>{toolLabel()}</span>
      {details() && <span>| {details()}</span>}
    </div>
  );
}
