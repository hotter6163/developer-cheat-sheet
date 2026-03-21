import { parseKeys } from "../lib/keybind";
import type { Shortcut } from "../lib/tauri";

interface Props {
  shortcut: Shortcut;
}

export default function ShortcutItem(props: Props) {
  const keys = () => parseKeys(props.shortcut.keys);
  const stars = () => {
    const d = props.shortcut.difficulty;
    return { filled: d, empty: 3 - d };
  };
  const timesShown = () => props.shortcut.times_shown || 0;

  return (
    <div class="flex items-center gap-3 px-3 py-2 hover:bg-[#f8f9fa] transition-colors group" style={{ "border-bottom": "1px solid #f1f3f5" }}>
      <div class="flex items-center gap-1 min-w-[120px] flex-shrink-0">
        {keys().map(k => (
          <span class="keycap">{k}</span>
        ))}
      </div>
      <div class="flex-1 text-sm truncate" style={{ color: "var(--text-primary)" }}>
        {props.shortcut.action}
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <span class="text-xs">
          {[1, 2, 3].map(i => (
            <span style={{ color: i <= stars().filled ? "var(--star-filled)" : "var(--star-empty)" }}>{"\u2605"}</span>
          ))}
        </span>
        {timesShown() > 0 && (
          <span class="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            {timesShown()}\u56DE
          </span>
        )}
      </div>
    </div>
  );
}
