import { For, Show, createMemo } from "solid-js";
import { parseKeys } from "../lib/keybind";
import type { Category, Shortcut } from "../lib/tauri";

interface Props {
  categories: Category[];
  shortcuts: Shortcut[];
  loading: boolean;
}

function Keycap(props: { children: string }) {
  return (
    <span class="keycap">{props.children}</span>
  );
}

function DifficultyStars(props: { level: number }) {
  return (
    <span class="text-xs">
      {[1, 2, 3].map(i => (
        <span style={{ color: i <= props.level ? "var(--star-filled)" : "var(--star-empty)" }}>★</span>
      ))}
    </span>
  );
}

function ShortcutCard(props: { shortcut: Shortcut }) {
  const keys = () => parseKeys(props.shortcut.keys);
  const timesShown = () => props.shortcut.times_shown || 0;

  return (
    <div class="flex items-center gap-3 px-3 py-2 hover:bg-[#f8f9fa] transition-colors rounded" style={{ "border-bottom": "1px solid #f1f3f5" }}>
      <div class="flex items-center gap-1 min-w-[100px] flex-shrink-0">
        {keys().map(k => <Keycap>{k}</Keycap>)}
      </div>
      <div class="flex-1 text-sm truncate" style={{ color: "var(--text-primary)" }}>
        {props.shortcut.action}
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <DifficultyStars level={props.shortcut.difficulty} />
        {timesShown() > 0 && (
          <span class="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            {timesShown()}回
          </span>
        )}
      </div>
    </div>
  );
}

export default function ShortcutGrid(props: Props) {
  const grouped = createMemo(() => {
    const map = new Map<string, { category: Category | null; items: Shortcut[] }>();
    for (const sc of props.shortcuts) {
      const catId = sc.category_id || "_uncategorized";
      if (!map.has(catId)) {
        const cat = props.categories.find(c => c.id === catId) || null;
        map.set(catId, { category: cat, items: [] });
      }
      map.get(catId)!.items.push(sc);
    }
    return [...map.values()];
  });

  return (
    <div class="flex-1 p-4" style={{ background: "var(--bg-primary)" }}>
      <Show when={props.loading}>
        <div class="flex items-center justify-center h-full" style={{ color: "var(--text-muted)" }}>
          Loading...
        </div>
      </Show>

      <Show when={!props.loading && props.shortcuts.length === 0}>
        <div class="flex items-center justify-center h-full" style={{ color: "var(--text-muted)" }}>
          No shortcuts found
        </div>
      </Show>

      <Show when={!props.loading && props.shortcuts.length > 0}>
        {/* Multi-column grid of categories */}
        <div class="columns-1 lg:columns-2 xl:columns-3 gap-6 space-y-4">
          <For each={grouped()}>
            {(group) => (
              <div
                id={`cat-${group.category?.id || "_uncategorized"}`}
                data-category-id={group.category?.id || "_uncategorized"}
                class="break-inside-avoid rounded-lg border overflow-hidden"
                style={{ "border-color": "var(--border)" }}
              >
                {/* Category header */}
                <div
                  class="px-3 py-2 text-xs font-semibold uppercase tracking-wide sticky top-0"
                  style={{ background: "#f1f3f5", color: "var(--text-secondary)", "border-bottom": "1px solid var(--border)" }}
                >
                  {group.category?.name || "その他"}
                  <span class="ml-2 font-normal normal-case" style={{ color: "var(--text-muted)" }}>
                    ({group.items.length})
                  </span>
                </div>
                {/* Shortcuts */}
                <For each={group.items}>
                  {(sc) => <ShortcutCard shortcut={sc} />}
                </For>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
