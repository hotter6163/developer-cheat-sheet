export type VimAction =
  | { type: "toolSelect"; index: number }
  | { type: "toolNext" }
  | { type: "toolPrev" }
  | { type: "scrollDown" }
  | { type: "scrollUp" }
  | { type: "scrollTop" }
  | { type: "scrollBottom" }
  | { type: "categoryNext" }
  | { type: "categoryPrev" }
  | { type: "searchFocus" }
  | { type: "searchBlur" }
  | { type: "settingsToggle" }
  | { type: "chatToggle" }
  | { type: "quit" }
  | { type: "help" };

type VimCallback = (action: VimAction) => void;

export function createVimKeyHandler(callback: VimCallback) {
  let pendingKey = "";
  let pendingTimer: ReturnType<typeof setTimeout> | null = null;
  let onPendingChange: ((key: string) => void) | null = null;

  const clearPending = () => {
    pendingKey = "";
    if (pendingTimer) clearTimeout(pendingTimer);
    pendingTimer = null;
    onPendingChange?.("");
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Skip if input is focused
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select") {
      // Only handle Esc in input
      if (e.key === "Escape") {
        callback({ type: "searchBlur" });
        e.preventDefault();
      }
      return;
    }

    // Ctrl combinations
    if (e.ctrlKey) {
      if (e.key === "d") { callback({ type: "scrollDown" }); e.preventDefault(); return; }
      if (e.key === "u") { callback({ type: "scrollUp" }); e.preventDefault(); return; }
      return;
    }

    // Key sequences (gg, [[, ]])
    if (pendingKey) {
      const seq = pendingKey + e.key;
      clearPending();
      if (seq === "gg") { callback({ type: "scrollTop" }); e.preventDefault(); return; }
      if (seq === "]]") { callback({ type: "categoryNext" }); e.preventDefault(); return; }
      if (seq === "[[") { callback({ type: "categoryPrev" }); e.preventDefault(); return; }
      // Didn't match a sequence, fall through to single key handling
    }

    // Start potential sequence
    if (e.key === "g" || e.key === "]" || e.key === "[") {
      pendingKey = e.key;
      onPendingChange?.(e.key);
      pendingTimer = setTimeout(clearPending, 300);
      e.preventDefault();
      return;
    }

    // Single keys
    switch (e.key) {
      case "h": callback({ type: "toolPrev" }); e.preventDefault(); break;
      case "l": callback({ type: "toolNext" }); e.preventDefault(); break;
      case "j": callback({ type: "scrollDown" }); e.preventDefault(); break;
      case "k": callback({ type: "scrollUp" }); e.preventDefault(); break;
      case "G": callback({ type: "scrollBottom" }); e.preventDefault(); break;
      case "/": callback({ type: "searchFocus" }); e.preventDefault(); break;
      case ",": callback({ type: "settingsToggle" }); e.preventDefault(); break;
      case "a": callback({ type: "chatToggle" }); e.preventDefault(); break;
      case "q": callback({ type: "quit" }); e.preventDefault(); break;
      case "?": callback({ type: "help" }); e.preventDefault(); break;
      case "Escape": callback({ type: "quit" }); e.preventDefault(); break;
      case "1": callback({ type: "toolSelect", index: 0 }); e.preventDefault(); break;
      case "2": callback({ type: "toolSelect", index: 1 }); e.preventDefault(); break;
      case "3": callback({ type: "toolSelect", index: 2 }); e.preventDefault(); break;
      case "4": callback({ type: "toolSelect", index: 3 }); e.preventDefault(); break;
      case "5": callback({ type: "toolSelect", index: 4 }); e.preventDefault(); break;
      case "6": callback({ type: "toolSelect", index: 5 }); e.preventDefault(); break;
    }
  };

  return {
    handleKeyDown,
    cleanup: clearPending,
    onPendingKeyChange(fn: (key: string) => void) {
      onPendingChange = fn;
    },
  };
}
