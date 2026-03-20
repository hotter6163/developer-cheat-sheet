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
    <div class="flex items-center gap-3 px-4 py-1.5 hover:opacity-90 transition-opacity group" style={{ "border-bottom": "1px solid var(--border)" }}>
      <div class="flex items-center gap-1 min-w-[120px] flex-shrink-0">
        {keys().map(k => (
          <span class="keycap">{k}</span>
        ))}
      </div>
      <div class="flex-1 text-sm truncate" style={{ color: "var(--text-primary)" }}>
        {props.shortcut.action}
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <span class="text-xs" style={{ color: "var(--star-filled)" }}>
          {"\u2605".repeat(stars().filled)}
          <span style={{ color: "var(--star-empty)" }}>{"\u2606".repeat(stars().empty)}</span>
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
