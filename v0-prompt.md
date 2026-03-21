# v0 Prompt for DevShortcutCoach UI Design

Below is the prompt to paste into v0.dev. Copy the entire block between the `---` lines.

---

Design a **floating desktop app UI** (600px wide, 500px tall, fixed size) for a keyboard shortcut coach called "DevShortcutCoach". The app helps developers learn keyboard shortcuts for terminal tools (ghostty, tmux, neovim, lazyvim, lazygit).

## Design Requirements

- **Light theme**, clean and minimal. No dark mode.
- **macOS native feel** — similar to Spotlight or Raycast. Frameless window with subtle rounded corners and a soft drop shadow.
- **No window decorations** — the top 24px is a draggable titlebar area (invisible, just spacing).
- **Keyboard-first UX** — all interactions should feel natural for keyboard users.
- **Use Tailwind CSS** utility classes.
- **Font**: system font (-apple-system). Monospace for keycaps (SF Mono / JetBrains Mono).

## Layout (top to bottom)

### 1. Search Bar (top, sticky)
- Left: a subtle search icon (magnifying glass)
- Center: text input field, placeholder "Search shortcuts..."
- Right: a small colored badge showing the detected tool name (e.g. "lazygit"), plus a gear icon button for settings
- Background slightly tinted (e.g. `#f8f9fa`), bottom border

### 2. Context Banner (1 line, compact)
- Small muted text: `Context: lazygit > Files panel | ~/project | tmux: dev`
- Very compact, informational only

### 3. Tool Tabs (horizontal)
- 5 pill-shaped tabs: `ghostty`, `tmux`, `neovim`, `lazyvim`, `lazygit`
- Active tab has filled accent color background with white text
- Inactive tabs are subtle/muted

### 4. Shortcut List (main scrollable area)
This is the core of the UI. Grouped by **category** with sticky headers.

Each **category header**:
- Light gray background, small bold text (e.g. "File Operations", "Pane Operations")

Each **shortcut row**:
- **Left side**: Keyboard key badges in "keycap" style — each key in its own rounded pill/box with a subtle border and inset shadow to look like a physical keyboard key. Examples:
  - `⌃` `b` `%` (three separate keycaps for Ctrl+b %)
  - `Space` (single keycap)
  - `g` `g` (two keycaps for gg)
  - `⌘` `⇧` `K` (three keycaps for Cmd+Shift+K)
- **Center**: Action description in Japanese (e.g. "ペインを垂直分割")
- **Right side**:
  - Difficulty indicator using filled/empty stars (★★☆ = intermediate)
  - View count badge (e.g. "3回") shown only if > 0, in muted text

The keycap style is very important — it should look like actual keyboard keys:
- Slightly raised appearance (subtle `box-shadow: 0 2px 0 rgba(0,0,0,0.1)`)
- Light gray background (`#f1f3f5`), thin border (`#ced4da`)
- Rounded corners (4px)
- Monospace font, bold
- Min-width so single characters don't look too narrow

### 5. Footer (bottom, sticky)
- Very small muted text: "Search to filter | Esc to close | 265 shortcuts"

## Settings Panel (overlay)
When the gear icon is clicked, a full-height overlay slides in from the right (or replaces the main content):
- "Settings" header with a back arrow
- Section: Hotkey (display current `Cmd+Shift+K`, read-only for now)
- Section: Display (toggle for "Hide mastered shortcuts")
- Section: LLM (grayed out, "Coming in Phase 2")
- Save / Cancel buttons at bottom

## Sample Data for the Mock

Show this example data when "lazygit" tab is active:

**Category: File Operations**
| Keys | Action | Difficulty |
|------|--------|-----------|
| `space` | ステージ/アンステージ切替 | ★☆☆ |
| `a` | すべてステージ | ★☆☆ |
| `d` | 変更を破棄 | ★★☆ |
| `e` | ファイルを編集 | ★☆☆ |

**Category: Commit Operations**
| Keys | Action | Difficulty |
|------|--------|-----------|
| `c` | コミット | ★☆☆ |
| `Shift+A` | amendコミット | ★★☆ |
| `Shift+C` | エディタでコミット | ★★☆ |

**Category: Branch Operations**
| Keys | Action | Difficulty |
|------|--------|-----------|
| `n` | 新規ブランチ作成 | ★☆☆ |
| `space` | チェックアウト | ★☆☆ |
| `M` | マージ | ★★☆ |
| `r` | リベース | ★★★ |

**Category: Navigation**
| Keys | Action | Difficulty |
|------|--------|-----------|
| `[` | 前のパネルへ移動 | ★☆☆ |
| `]` | 次のパネルへ移動 | ★☆☆ |
| `1`-`5` | パネルを番号で切替 | ★★☆ |

## Color Palette
- Background: `#ffffff` (primary), `#f8f9fa` (secondary)
- Text: `#1a1a2e` (primary), `#495057` (secondary), `#868e96` (muted)
- Accent: `#4263eb` (indigo blue)
- Border: `#dee2e6`
- Keycap: bg `#f1f3f5`, border `#ced4da`
- Stars: filled `#f59f00`, empty `#dee2e6`

## What NOT to include
- No sidebar navigation
- No complex animations
- No emoji in the UI (text-based icons only, like the search magnifying glass SVG)
- No dark mode toggle
- No login/auth

---

## How to use this prompt

1. Go to [v0.dev](https://v0.dev)
2. Paste the content between the `---` lines above
3. v0 will generate a React + Tailwind component
4. Iterate on the design by chatting (e.g. "make the keycaps more 3D", "add more spacing between rows")
5. Once satisfied, share the result or export the code
6. The generated React code can be adapted to SolidJS with minimal changes
