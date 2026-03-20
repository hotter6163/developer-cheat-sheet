import { createSignal, onCleanup } from "solid-js";

interface Props {
  detectedTool: string;
  onSearch: (query: string) => void;
  onSettingsClick: () => void;
}

export default function SearchBar(props: Props) {
  const [value, setValue] = createSignal("");
  let timer: ReturnType<typeof setTimeout>;

  const handleInput = (e: Event) => {
    const v = (e.target as HTMLInputElement).value;
    setValue(v);
    clearTimeout(timer);
    timer = setTimeout(() => props.onSearch(v), 200);
  };

  onCleanup(() => clearTimeout(timer));

  return (
    <div class="flex items-center gap-2 px-4 py-3 border-b" style={{ "border-color": "var(--border)", background: "var(--bg-secondary)" }}>
      <svg class="w-4 h-4 flex-shrink-0" style={{ color: "var(--text-muted)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="text"
        placeholder="Search shortcuts..."
        value={value()}
        onInput={handleInput}
        class="flex-1 bg-transparent outline-none text-sm"
        style={{ color: "var(--text-primary)" }}
        autofocus
      />
      <span class="text-xs px-2 py-0.5 rounded" style={{ background: "var(--accent)", color: "var(--bg-primary)", "font-weight": "600" }}>
        {props.detectedTool}
      </span>
      <button
        onClick={props.onSettingsClick}
        class="p-1 rounded hover:opacity-80 transition-opacity"
        style={{ color: "var(--text-muted)" }}
        title="Settings"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>
    </div>
  );
}
