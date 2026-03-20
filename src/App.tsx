import type { Component } from "solid-js";

const App: Component = () => {
  return (
    <div class="flex flex-col h-screen bg-[var(--bg-primary)]">
      {/* Custom title bar */}
      <div
        data-tauri-drag-region
        class="flex items-center justify-between h-8 px-3 bg-[var(--bg-secondary)] select-none"
      >
        <span class="text-xs text-[var(--text-secondary)]">
          DevShortcutCoach
        </span>
      </div>

      {/* Main content */}
      <div class="flex-1 flex items-center justify-center p-4">
        <div class="text-center">
          <h1 class="text-2xl font-bold text-[var(--text-primary)] mb-2">
            DevShortcutCoach
          </h1>
          <p class="text-sm text-[var(--text-secondary)]">
            Ready to learn shortcuts
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;
