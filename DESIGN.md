# DevShortcutCoach — 技術設計書 v0.1

## 1. 技術スタック

| レイヤー | 技術 | 理由 |
|---------|------|------|
| アプリフレームワーク | **Tauri v2** | 軽量(5-10MB)、起動200ms以下、Rust バックエンド、低メモリ(常駐20-30MB) |
| バックエンド | **Rust** | macOS ネイティブAPI(CGEvent, Keychain)への直接アクセス |
| フロントエンド | **SolidJS + TypeScript** | 仮想DOMなしで高速描画、バンドル7KB、ストリーミング更新に最適 |
| スタイリング | **Tailwind CSS v4** | ダークテーマ対応容易、ユーティリティファースト |
| ビルドツール | **Vite** | 高速HMR |
| パッケージマネージャ | **pnpm** | 高速、ディスク効率 |
| データ保存 | **SQLite (rusqlite)** | FTS5全文検索、数万件でもミリ秒応答 |
| 設定 | **TOML** + macOS Keychain | 可読性の高い設定ファイル + API キー暗号化保存 |

### React/Svelte を選ばない理由

- React: 仮想DOMのオーバーヘッドがこの規模では不要。バンドルサイズ大
- Svelte: 有力だが TypeScript 統合とエコシステムの成熟度で SolidJS を優先

---

## 2. アーキテクチャ概要

```
┌─────────────────────────────────────────────────────┐
│                   macOS System                       │
│                                                      │
│  ghostty (Terminal)       tmux server                │
│         │                     │                      │
│         ▼                     ▼                      │
│  ┌───────────────────────────────────────────────┐  │
│  │            Tauri v2 Application                │  │
│  │                                                │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │          Rust Backend (Core)             │  │  │
│  │  │                                          │  │  │
│  │  │  ┌────────────┐  ┌──────────────────┐   │  │  │
│  │  │  │  Hotkey     │  │ Context Engine   │   │  │  │
│  │  │  │  Manager    │  │  - tmux capture  │   │  │  │
│  │  │  │ (CGEvent)   │  │  - process detect│   │  │  │
│  │  │  └────────────┘  │  - neovim RPC    │   │  │  │
│  │  │                   └──────────────────┘   │  │  │
│  │  │  ┌────────────┐  ┌──────────────────┐   │  │  │
│  │  │  │ Cheatsheet │  │ Config Manager   │   │  │  │
│  │  │  │ DB (SQLite)│  │ (TOML + Keychain)│   │  │  │
│  │  │  └────────────┘  └──────────────────┘   │  │  │
│  │  │  ┌────────────┐                          │  │  │
│  │  │  │ LLM Gateway│  (Phase 2)               │  │  │
│  │  │  │ (Provider  │                          │  │  │
│  │  │  │  Abstrac.) │                          │  │  │
│  │  │  └────────────┘                          │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  │                  ▲                             │  │
│  │                  │ Tauri IPC (invoke/event)    │  │
│  │                  ▼                             │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │     SolidJS Frontend (WebKitView)       │  │  │
│  │  │                                          │  │  │
│  │  │  SearchBar / ContextBanner /             │  │  │
│  │  │  ShortcutList / SettingsPanel            │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### コンポーネント責務

| コンポーネント | 責務 |
|---|---|
| **Hotkey Manager** | CGEvent tap でグローバルホットキー監視。ウィンドウの表示/非表示トグル |
| **Context Engine** | tmux CLI / プロセステーブルからアクティブツール・画面内容を収集 |
| **Cheatsheet DB** | SQLite にショートカットデータ格納。FTS5 全文検索・フィルタ提供 |
| **Config Manager** | TOML 設定ファイル管理。API キーは macOS Keychain に暗号化保存 |
| **LLM Gateway** (Phase 2) | 複数プロバイダへのリクエスト、ストリーミング、プロンプト組み立て |
| **Frontend** | Spotlight 風オーバーレイUI。検索 + 結果リスト + 設定画面 |

---

## 3. コンテキスト取得

### 3.1 取得フロー

```
ホットキー押下
  │
  ▼
① ghostty がアクティブウィンドウか判定
   (NSWorkspace.frontmostApplication の bundleIdentifier)
  │
  ▼
② tmux セッション情報取得
   tmux display-message -p '#{session_name}:#{window_index}.#{pane_index}'
  │
  ▼
③ アクティブペインの画面キャプチャ
   tmux capture-pane -t {target} -p -S -50
  │
  ▼
④ フォアグラウンドプロセス判定
   tmux display-message -p -t {target} '#{pane_pid}'
   → ps -o comm= -p $(pgrep -P {pane_pid})
  │
  ▼
⑤ ツール判定 → コンテキストオブジェクト構築
```

### 3.2 アクティブツール判定

```rust
#[derive(Debug, Clone, Serialize)]
pub enum ActiveTool {
    Neovim { mode: Option<String>, buffer_name: Option<String> },
    Lazygit { panel: Option<String> },
    Tmux,
    Ghostty,
    Shell { cwd: String },
    Unknown,
}

pub fn detect_active_tool(pane_pid: u32) -> ActiveTool {
    // 1. pane_pid の子プロセスツリーを走査
    // 2. プロセス名マッチング:
    //    "nvim" → Neovim
    //    "lazygit" → Lazygit
    //    その他 → Shell/Tmux
}
```

### 3.3 ghostty コンテキスト

- ghostty + tmux 共存前提: ghostty はコンテナ、内部ツールを tmux 経由で判定
- ghostty 単体（tmux なし）: ghostty ショートカットのみ表示
- `~/.config/ghostty/config` をパースしてカスタムキーバインドも読み取り可能

---

## 4. データベース設計（SQLite）

```sql
CREATE TABLE tools (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    version     TEXT,
    config_path TEXT
);

CREATE TABLE categories (
    id      TEXT PRIMARY KEY,
    name    TEXT NOT NULL,
    name_en TEXT,
    tool_id TEXT NOT NULL REFERENCES tools(id)
);

CREATE TABLE shortcuts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    tool_id     TEXT NOT NULL REFERENCES tools(id),
    category_id TEXT REFERENCES categories(id),
    keys        TEXT NOT NULL,        -- "Ctrl+b %" 表示用
    keys_raw    TEXT NOT NULL,        -- "C-b %" 正規化形式
    action      TEXT NOT NULL,        -- "ペインを垂直分割"
    action_en   TEXT,
    description TEXT,
    context     TEXT,                 -- "normal_mode", "files_panel" 等
    difficulty  INTEGER DEFAULT 1,   -- 1:基本 2:中級 3:上級
    tags        TEXT,                -- JSON配列 ["split", "pane"]
    source      TEXT DEFAULT 'builtin'
);

-- 全文検索用
CREATE VIRTUAL TABLE shortcuts_fts USING fts5(
    keys, action, description, tags,
    content='shortcuts',
    content_rowid='id'
);

-- ユーザー習熟度
CREATE TABLE user_progress (
    shortcut_id INTEGER REFERENCES shortcuts(id),
    times_shown INTEGER DEFAULT 0,
    last_shown  DATETIME,
    mastery     REAL DEFAULT 0.0,
    PRIMARY KEY (shortcut_id)
);

-- LLM応答キャッシュ (Phase 2)
CREATE TABLE llm_cache (
    cache_key   TEXT PRIMARY KEY,
    response    TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    ttl_seconds INTEGER DEFAULT 600
);
```

---

## 5. チートシートデータ管理

### 初期データ形式（TOML）

```toml
# data/shortcuts/tmux.toml
[tool]
id = "tmux"
name = "tmux"

[[categories]]
id = "pane"
name = "ペイン操作"
name_en = "Pane Operations"

[[shortcuts]]
keys = "C-b %"
action = "ペインを垂直分割"
action_en = "Split pane vertically"
category = "pane"
difficulty = 1
tags = ["split", "pane"]

[[shortcuts]]
keys = "C-b \""
action = "ペインを水平分割"
action_en = "Split pane horizontally"
category = "pane"
difficulty = 1
tags = ["split", "pane"]
```

各ツール分を `data/shortcuts/` に配置し、初回起動時に SQLite へインポート。アプリ更新時は差分マージ（ユーザーカスタムデータは別テーブルで保護）。

---

## 6. LLM 連携（Phase 2）

### プロバイダ抽象化

```rust
#[async_trait]
pub trait LlmProvider: Send + Sync {
    fn name(&self) -> &str;
    async fn complete_stream(
        &self,
        request: &CompletionRequest,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<StreamChunk>> + Send>>>;
}

// 具体実装
pub struct AnthropicProvider { api_key: String, model: String }
pub struct OpenAiProvider { api_key: String, model: String }
pub struct OllamaProvider { base_url: String, model: String }
```

### ストリーミング処理

```
Frontend (SolidJS)          Tauri IPC            Rust Backend
    │                          │                      │
    │  invoke("ask_llm")      │                      │
    │─────────────────────────▶│  complete_stream()   │
    │                          │─────────────────────▶│
    │  event: "llm:chunk"     │◀─── StreamChunk ─────│
    │◀─────────────────────────│                      │
    │  (リアルタイム描画)       │◀─── StreamDone ──────│
    │  event: "llm:done"      │                      │
    │◀─────────────────────────│                      │
```

### キャッシュ戦略

- キャッシュキー: `hash(active_tool + tool_state + captured_content_summary)`
- TTL: 10分（設定変更可能）
- SQLite `llm_cache` テーブルに保存

---

## 7. 設定管理

### ファイル構成

```
~/.config/devshortcutcoach/
├── config.toml          # メイン設定
├── data/
│   └── shortcuts.db     # SQLite データベース
└── cache/
    └── llm_cache.db     # LLM応答キャッシュ (Phase 2)
```

### APIキーの暗号化保存

macOS Keychain Services を利用。平文でファイルに保存しない。

```rust
use security_framework::passwords::{set_generic_password, get_generic_password};

const SERVICE_NAME: &str = "com.devshortcutcoach";

pub fn store_api_key(provider: &str, key: &str) -> Result<()> {
    set_generic_password(SERVICE_NAME, provider, key.as_bytes())?;
    Ok(())
}

pub fn get_api_key(provider: &str) -> Result<String> {
    let bytes = get_generic_password(SERVICE_NAME, provider)?;
    Ok(String::from_utf8(bytes)?)
}
```

---

## 8. UI 設計

### ウィンドウ挙動

- **表示**: ホットキーでトグル。画面中央上部（Spotlight 位置）
- **ウィンドウ属性**: `NSPanel` ベース、常に最前面、影あり、角丸
- **アニメーション**: フェードイン 100ms
- **サイズ**: 幅 600px、高さ 400〜600px（コンテンツ量に応じて可変）

### フロントエンド構成

```
src/
├── App.tsx
├── index.tsx
├── components/
│   ├── SearchBar.tsx        # 検索入力
│   ├── ContextBanner.tsx    # コンテキスト表示
│   ├── ShortcutList.tsx     # ショートカット一覧
│   ├── ShortcutItem.tsx     # 個別ショートカット行（キーキャップ風）
│   ├── ToolTabs.tsx         # ツール切り替えタブ
│   ├── AiSuggestion.tsx     # LLM応答エリア (Phase 2)
│   └── SettingsPanel.tsx    # 設定画面
├── stores/
│   ├── context.ts           # コンテキスト状態管理
│   ├── shortcuts.ts         # ショートカットデータ
│   └── settings.ts          # 設定状態
├── lib/
│   ├── tauri.ts             # Tauri invoke ラッパー
│   └── keybind.ts           # キー表記フォーマット
└── styles/
    └── global.css           # Tailwind + カスタムスタイル
```

---

## 9. プロジェクトディレクトリ構造

```
devshortcutcoach/
├── src-tauri/                          # Rust バックエンド
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/
│   │   └── default.json
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── context.rs              # コンテキスト取得
│   │   │   ├── shortcuts.rs            # ショートカット検索
│   │   │   ├── llm.rs                  # LLM問い合わせ (Phase 2)
│   │   │   └── settings.rs             # 設定読み書き
│   │   ├── context/
│   │   │   ├── mod.rs
│   │   │   ├── tmux.rs
│   │   │   ├── process.rs
│   │   │   ├── neovim.rs
│   │   │   └── ghostty.rs
│   │   ├── llm/                        # Phase 2
│   │   │   ├── mod.rs
│   │   │   ├── anthropic.rs
│   │   │   ├── openai.rs
│   │   │   ├── ollama.rs
│   │   │   └── prompt.rs
│   │   ├── db/
│   │   │   ├── mod.rs
│   │   │   ├── migrations.rs
│   │   │   └── queries.rs
│   │   ├── config/
│   │   │   ├── mod.rs
│   │   │   └── keychain.rs
│   │   └── hotkey/
│   │       └── mod.rs
│   └── resources/
│       └── migrations/
│           └── 001_initial.sql
│
├── src/                                # SolidJS フロントエンド
│   ├── App.tsx
│   ├── index.tsx
│   ├── components/
│   ├── stores/
│   ├── lib/
│   └── styles/
│
├── data/                               # ショートカット定義データ
│   └── shortcuts/
│       ├── tmux.toml
│       ├── neovim.toml
│       ├── lazyvim.toml
│       ├── lazygit.toml
│       └── ghostty.toml
│
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── SPEC.md
├── DESIGN.md
└── Makefile
```

---

## 10. ビルド・配布

### 開発

```bash
pnpm install
pnpm tauri dev          # 開発サーバー（ホットリロード）
```

### リリースビルド

```bash
pnpm tauri build        # → src-tauri/target/release/bundle/
```

出力: `.app` バンドル + `.dmg` インストーラー

### macOS 権限

- **アクセシビリティ権限**: グローバルホットキー登録に必要。初回起動時にガイド表示
- `AXIsProcessTrusted()` で権限状態を確認、未許可ならシステム設定へ誘導
- 権限なしでも動作する最低限モード（手動ツール選択）を用意

---

## 11. 技術的リスクと対策

| リスク | 対策 |
|---|---|
| グローバルホットキーにアクセシビリティ権限が必要 | 初回起動ガイド + 権限なしフォールバック（手動ツール選択） |
| tmux 未起動の場合 | ghostty 単体ショートカットのみ表示。graceful degradation |
| Neovim ソケット検出失敗 | `/tmp/nvim.*` グロブ + lsof で探索。失敗時は汎用ショートカット表示 |
| LLM API レイテンシ (Phase 2) | ストリーミング + キャッシュ。オフライン時はチートシートDBのみ |
| ショートカットデータの陳腐化 | TOML ファイルをアプリ更新時に差分マージ。ユーザーカスタムは保護 |
