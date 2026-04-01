import { Show, onMount, onCleanup, createEffect } from "solid-js";

interface Props {
  show: boolean;
  onClose: () => void;
}

const bindings = [
  { section: "Navigation", keys: [
    { key: "j / k", action: "Scroll down / up" },
    { key: "h / l", action: "Previous / next tool" },
    { key: "1-6", action: "Select tool directly" },
    { key: "]] / [[", action: "Next / previous category" },
  ]},
  { section: "Scroll", keys: [
    { key: "Ctrl+d / Ctrl+u", action: "Half page down / up" },
    { key: "gg / G", action: "Go to top / bottom" },
  ]},
  { section: "AI Chat", keys: [
    { key: "a", action: "Toggle AI chat panel" },
    { key: "i", action: "Focus input (insert mode)" },
    { key: "h / l", action: "Switch Chat / History tab" },
    { key: "j / k", action: "Scroll chat / navigate history" },
    { key: "Enter", action: "Expand/collapse history entry" },
    { key: "r", action: "Re-ask selected history" },
    { key: "d", action: "Delete selected history" },
  ]},
  { section: "Actions", keys: [
    { key: "/", action: "Focus search" },
    { key: "Esc", action: "Clear search / close" },
    { key: ",", action: "Toggle settings" },
    { key: "q", action: "Close window" },
    { key: "?", action: "Toggle this help" },
  ]},
];

export default function KeybindHelp(props: Props) {
  let scrollRef: HTMLDivElement | undefined;

  const handleKey = (e: KeyboardEvent) => {
    if (!props.show) return;

    switch (e.key) {
      case "j":
        scrollRef?.scrollBy({ top: 80, behavior: "smooth" });
        break;
      case "k":
        scrollRef?.scrollBy({ top: -80, behavior: "smooth" });
        break;
      case "G":
        scrollRef?.scrollTo({ top: scrollRef.scrollHeight, behavior: "smooth" });
        break;
      case "Escape":
      case "q":
      case "?":
        props.onClose();
        break;
      default:
        return; // Don't stop propagation for unhandled keys
    }
    e.preventDefault();
    e.stopPropagation();
  };

  onMount(() => window.addEventListener("keydown", handleKey, true));
  onCleanup(() => window.removeEventListener("keydown", handleKey, true));

  return (
    <Show when={props.show}>
      <div
        class="absolute inset-0 z-50 flex items-center justify-center"
        style={{ background: "rgba(0,0,0,0.4)" }}
        onClick={props.onClose}
      >
        <div
          ref={scrollRef}
          class="rounded-lg p-6 max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto"
          style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>Keyboard Shortcuts</h2>
            <button onClick={props.onClose} class="text-sm px-2 py-1 rounded hover:bg-[#e9ecef]" style={{ color: "var(--text-muted)" }}>
              Esc
            </button>
          </div>
          {bindings.map(section => (
            <div class="mb-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
                {section.section}
              </h3>
              <div class="space-y-1">
                {section.keys.map(bind => (
                  <div class="flex items-center gap-3 py-1">
                    <div class="min-w-[120px] flex-shrink-0">
                      {bind.key.split(" / ").map((k, i) => (
                        <>
                          {i > 0 && <span class="mx-1" style={{ color: "var(--text-muted)" }}>/</span>}
                          <span class="keycap">{k}</span>
                        </>
                      ))}
                    </div>
                    <span class="text-sm" style={{ color: "var(--text-secondary)" }}>{bind.action}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div class="mt-4 pt-3 border-t text-xs" style={{ "border-color": "var(--border)", color: "var(--text-muted)" }}>
            Launch via Raycast or app launcher
          </div>
        </div>
      </div>
    </Show>
  );
}
