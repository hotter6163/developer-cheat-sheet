import { For, Show, createMemo } from "solid-js";
import ShortcutItem from "./ShortcutItem";
import type { Category, Shortcut } from "../lib/tauri";

interface Props {
  categories: Category[];
  shortcuts: Shortcut[];
  loading: boolean;
}

export default function ShortcutList(props: Props) {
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
    <div class="flex-1 overflow-y-auto" style={{ background: "var(--bg-primary)" }}>
      <Show when={props.loading}>
        <div class="flex items-center justify-center py-8" style={{ color: "var(--text-muted)" }}>
          <span class="text-sm">Loading...</span>
        </div>
      </Show>
      <Show when={!props.loading && props.shortcuts.length === 0}>
        <div class="flex items-center justify-center py-8" style={{ color: "var(--text-muted)" }}>
          <span class="text-sm">No shortcuts found</span>
        </div>
      </Show>
      <Show when={!props.loading && props.shortcuts.length > 0}>
        <For each={grouped()}>
          {(group) => (
            <div>
              <div class="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide sticky top-0 z-10" style={{ background: "#f1f3f5", color: "var(--text-secondary)", "border-bottom": "1px solid var(--border)" }}>
                {group.category?.name || "\u305D\u306E\u4ED6"}
              </div>
              <For each={group.items}>
                {(sc) => <ShortcutItem shortcut={sc} />}
              </For>
            </div>
          )}
        </For>
      </Show>
    </div>
  );
}
