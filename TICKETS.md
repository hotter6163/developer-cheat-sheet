# Implementation Tickets - Phase 1 (MVP)

## 依存関係マップ

```
T-001 (スキャフォールディング)
  ├── T-002 (TOML データ) ─────────────────────┐
  ├── T-003 (SQLite + マイグレーション) ────────┤
  │     └── T-005 (Rust コマンド API) ──────────┤
  │           └── T-006 (メイン画面) ───────────┤
  │                 └── T-009 (確認回数トラッキング)
  ├── T-004 (コンテキストエンジン) ─────────────┤
  ├── T-008 (グローバルホットキー) ─────────────┘
  ├── T-010 (設定管理) ─────────────┐
  │     └── T-007 (設定画面) ───────┘
  └── T-011 (統合テスト + ビルド確認) ← 全チケット完了後

並列作業可能グループ:
  Group A: T-002, T-003, T-004, T-008, T-010 (T-001 完了後すべて並列着手可)
  Group B: T-005 (T-003 完了後)
  Group C: T-006, T-007 (それぞれ T-005, T-010 完了後、互いに並列可)
  Group D: T-009 (T-006 完了後)
  Group E: T-011 (全チケット完了後)
```

---

## T-001: プロジェクトスキャフォールディング（Tauri v2 + SolidJS + pnpm）

- **Priority**: P0
- **Depends on**: なし
- **Estimated complexity**: M
- **Description**: Tauri v2 + SolidJS + TypeScript + Tailwind CSS v4 + Vite + pnpm でプロジェクトの初期構造を構築する。設計書 Section 9 のディレクトリ構造に準拠し、Rust 側・フロントエンド側の両方が `pnpm tauri dev` で起動確認できる状態にする。
- **Acceptance Criteria**:
  - [ ] `pnpm install` が成功する
  - [ ] `pnpm tauri dev` で空のウィンドウ（SolidJS の Hello World）が表示される
  - [ ] Rust バックエンド（`src-tauri/`）のディレクトリ構造が設計書に準拠している（`commands/`, `context/`, `db/`, `config/`, `hotkey/` の各モジュールディレクトリが存在）
  - [ ] フロントエンド（`src/`）のディレクトリ構造が設計書に準拠している（`components/`, `stores/`, `lib/`, `styles/`）
  - [ ] Tailwind CSS v4 がフロントエンドで動作している（ダークテーマのベーススタイルが適用される）
  - [ ] `tauri.conf.json` でウィンドウ設定が仕様に合致（幅600px、装飾なし、常に最前面、透明背景）
  - [ ] Cargo.toml に必要な依存クレート（`rusqlite`, `serde`, `toml`, `tauri` 等）が定義されている
  - [ ] CI で `cargo check` と `pnpm build` が通る状態である

---

## T-002: チートシート TOML データ作成（5ツール分）

- **Priority**: P0
- **Depends on**: T-001
- **Estimated complexity**: L
- **Description**: ghostty, lazygit, tmux, neovim, lazyvim の5ツール分のショートカットデータを TOML 形式で作成する。設計書 Section 5 の形式に準拠し、`data/shortcuts/` に配置する。各ツール最低20件以上のショートカットを網羅し、カテゴリ・難易度・タグを付与する。
- **Acceptance Criteria**:
  - [ ] `data/shortcuts/ghostty.toml` が作成されている（カテゴリ: ウィンドウ操作、タブ操作、フォント操作、分割）
  - [ ] `data/shortcuts/lazygit.toml` が作成されている（カテゴリ: ファイル操作、ブランチ操作、コミット操作、スタッシュ、リモート）
  - [ ] `data/shortcuts/tmux.toml` が作成されている（カテゴリ: セッション、ウィンドウ、ペイン、コピーモード）
  - [ ] `data/shortcuts/neovim.toml` が作成されている（カテゴリ: モード切替、移動、編集、検索/置換、ウィンドウ、バッファ）
  - [ ] `data/shortcuts/lazyvim.toml` が作成されている（カテゴリ: Leader キー操作、LSP、Telescope、ファイルツリー、ターミナル）
  - [ ] 各ファイルが設計書の TOML スキーマに準拠（`[tool]`, `[[categories]]`, `[[shortcuts]]` セクション）
  - [ ] 各ショートカットに `keys`, `action`（日本語）, `action_en`（英語）, `category`, `difficulty`(1-3), `tags` が設定されている
  - [ ] TOML パース時にエラーが発生しない（バリデーションスクリプトで確認）

---

## T-003: SQLite データベース + マイグレーション

- **Priority**: P0
- **Depends on**: T-001
- **Estimated complexity**: M
- **Description**: rusqlite を使って SQLite データベースの初期化・マイグレーション機構を実装する。設計書 Section 4 のスキーマ（`tools`, `categories`, `shortcuts`, `shortcuts_fts`, `user_progress`）を作成し、TOML データからのインポート機能を実装する。
- **Acceptance Criteria**:
  - [ ] `~/.config/devshortcutcoach/data/shortcuts.db` にデータベースが作成される
  - [ ] `001_initial.sql` マイグレーションファイルが `src-tauri/resources/migrations/` に存在する
  - [ ] `tools`, `categories`, `shortcuts`, `shortcuts_fts`, `user_progress` テーブルが正しく作成される
  - [ ] FTS5 全文検索インデックス（`shortcuts_fts`）が `shortcuts` テーブルと同期される
  - [ ] TOML ファイルから SQLite へのインポート関数が実装されている
  - [ ] 初回起動時に `data/shortcuts/*.toml` を自動インポートする
  - [ ] 既にデータが存在する場合、重複インポートしない（冪等性）
  - [ ] マイグレーションのバージョン管理テーブルが存在し、適用済みマイグレーションを記録する
  - [ ] ユニットテストで DB 作成・インポート・クエリが検証されている

---

## T-004: コンテキストエンジン（tmux 連携 + プロセス判定）

- **Priority**: P0
- **Depends on**: T-001
- **Estimated complexity**: M
- **Description**: 設計書 Section 3 に基づき、アクティブツールの自動判定ロジックを実装する。tmux CLI との連携、プロセスツリー走査、NSWorkspace によるフォアグラウンドアプリ検出を行い、`ActiveTool` enum を返す。
- **Acceptance Criteria**:
  - [ ] `ActiveTool` enum が実装されている（`Neovim`, `Lazygit`, `Tmux`, `Ghostty`, `Shell`, `Unknown`）
  - [ ] `tmux display-message -p '#{pane_current_command}'` でアクティブコマンドを取得できる
  - [ ] `tmux display-message -p '#{session_name}:#{window_index}.#{pane_index}'` でセッション情報を取得できる
  - [ ] `tmux capture-pane -p -S -50` でペイン内容をキャプチャできる
  - [ ] プロセス名から `nvim` → Neovim、`lazygit` → Lazygit を正しく判定できる
  - [ ] tmux が起動していない場合、ghostty 判定またはエラーなく `Unknown` を返す（graceful degradation）
  - [ ] NSWorkspace API で ghostty がフォアグラウンドかどうか判定できる
  - [ ] コンテキスト取得全体が 300ms 以内に完了する
  - [ ] ユニットテスト（モック）+ 実環境での手動確認が行われている

---

## T-005: Rust 側コマンド API（Tauri invoke）

- **Priority**: P0
- **Depends on**: T-003, T-004
- **Estimated complexity**: M
- **Description**: フロントエンドから呼び出す Tauri コマンド（`invoke`）を実装する。ショートカット検索、コンテキスト取得、進捗更新の各 API を `src-tauri/src/commands/` に定義する。
- **Acceptance Criteria**:
  - [ ] `get_context` コマンド: 現在のアクティブツールとコンテキスト情報を返す
  - [ ] `search_shortcuts` コマンド: ツールID + 検索クエリでショートカットを FTS5 検索して返す
  - [ ] `get_shortcuts_by_tool` コマンド: ツールIDを指定してカテゴリ別にショートカット一覧を返す
  - [ ] `record_shortcut_view` コマンド: ショートカット表示時に `user_progress.times_shown` をインクリメントする
  - [ ] `get_user_progress` コマンド: 指定ショートカットの閲覧回数・習熟度を返す
  - [ ] 全コマンドが `#[tauri::command]` で登録され、フロントエンドから `invoke()` で呼び出せる
  - [ ] レスポンスが JSON シリアライズ可能な Rust 構造体で定義されている（`Serialize` derive）
  - [ ] エラー時は適切なエラー型を返す（フロントエンドでハンドリング可能）

---

## T-006: フロントエンド — メイン画面（検索バー + ツールタブ + ショートカットリスト）

- **Priority**: P0
- **Depends on**: T-005
- **Estimated complexity**: L
- **Description**: 仕様書 Section 5.1 のメイン画面 UI を SolidJS + Tailwind CSS で実装する。検索バー、コンテキストバナー、ツールタブ、カテゴリ別ショートカットリスト、キーキャップ風キー表示を含む。
- **Acceptance Criteria**:
  - [ ] `SearchBar` コンポーネント: インクリメンタルサーチでショートカットをフィルタリングできる
  - [ ] `ContextBanner` コンポーネント: 検出されたツール名とコンテキスト情報を表示する
  - [ ] `ToolTabs` コンポーネント: ghostty / lazygit / tmux / neovim / lazyvim のタブ切り替えができる
  - [ ] コンテキストエンジンで検出されたツールのタブが自動的にアクティブになる
  - [ ] `ShortcutList` コンポーネント: カテゴリ別にグルーピングされたショートカットを表示する
  - [ ] `ShortcutItem` コンポーネント: キーキャップ風のキー表記、操作説明、難易度（★表示）、確認回数を表示する
  - [ ] 検索バーにフォーカスが自動的に当たる（ウィンドウ表示時）
  - [ ] `Esc` キーでウィンドウを非表示にできる
  - [ ] ダークテーマがデフォルトで適用されている
  - [ ] 全操作がキーボードで完結する（マウス不要）
  - [ ] ウィンドウサイズが幅600px、高さ400-600px（コンテンツ量に応じて可変）

---

## T-007: フロントエンド — 設定画面

- **Priority**: P1
- **Depends on**: T-010
- **Estimated complexity**: M
- **Description**: 仕様書 Section 5.2 の設定画面を実装する。ホットキー変更、表示設定（テーマ・言語・習得済み非表示）、チートシートデータのインポート/エクスポート/リセット機能を含む。LLM 設定は Phase 2 のため UI のみプレースホルダー表示。
- **Acceptance Criteria**:
  - [ ] メイン画面の歯車アイコンから設定画面に遷移できる
  - [ ] 「← 戻る」ボタンでメイン画面に戻れる
  - [ ] ホットキー設定: 現在のホットキーを表示し、変更ボタンでキーキャプチャモードに入れる
  - [ ] 表示設定: テーマ（ダーク/ライト）、言語（日本語/英語）、習得済み非表示（ON/OFF）の切り替えができる
  - [ ] チートシートデータ: インポート（TOML ファイル選択）、エクスポート（ファイル保存ダイアログ）、リセット（確認ダイアログ付き）が動作する
  - [ ] LLM 設定セクションは「Phase 2 で利用可能」のプレースホルダーが表示される
  - [ ] 「保存」ボタンで設定が `config.toml` に永続化される
  - [ ] 「キャンセル」ボタンで変更を破棄してメイン画面に戻れる
  - [ ] 全操作がキーボードで完結する

---

## T-008: グローバルホットキー

- **Priority**: P0
- **Depends on**: T-001
- **Estimated complexity**: M
- **Description**: macOS の CGEvent tap を使ってグローバルホットキー（デフォルト `Cmd+Shift+K`）を実装する。ホットキー押下でフローティングウィンドウの表示/非表示をトグルする。アクセシビリティ権限の確認・誘導ロジックも含む。
- **Acceptance Criteria**:
  - [ ] `Cmd+Shift+K` でフローティングウィンドウが表示/非表示トグルされる
  - [ ] ウィンドウは画面中央上部（Spotlight 位置）に表示される
  - [ ] ウィンドウは `NSPanel` ベースで常に最前面に表示される
  - [ ] フェードインアニメーション（100ms）が適用される
  - [ ] `AXIsProcessTrusted()` でアクセシビリティ権限を確認する
  - [ ] 権限未許可時にシステム設定へ誘導するダイアログを表示する
  - [ ] 権限なしでもアプリがクラッシュしない（手動起動フォールバック）
  - [ ] ホットキーのキーコンビネーションは設定から変更可能な設計になっている（T-010 と連携）

---

## T-009: 確認回数トラッキング

- **Priority**: P1
- **Depends on**: T-006
- **Estimated complexity**: S
- **Description**: ショートカットが画面に表示されるたびに `user_progress` テーブルの `times_shown` をインクリメントし、確認回数を UI に反映する。一定期間確認しなくなったショートカットを「習得済み」として自動マークするロジックも実装する。
- **Acceptance Criteria**:
  - [ ] ショートカットが画面に表示された際に `times_shown` が +1 される
  - [ ] `last_shown` が表示時刻で更新される
  - [ ] ショートカットリストの各項目に確認回数が表示される（例: 「3回」）
  - [ ] 設定の `mastery_threshold` を超えた習熟度のショートカットに「習得済み」バッジが表示される
  - [ ] 一定期間（30日）確認されなかったショートカットの `mastery` が自動的に引き上げられる
  - [ ] 設定で「習得済み非表示」が ON の場合、習得済みショートカットが一覧から除外される
  - [ ] 「よく調べるキー」が確認回数の降順でソートまたはハイライトされる

---

## T-010: 設定管理（TOML + Keychain）

- **Priority**: P1
- **Depends on**: T-001
- **Estimated complexity**: S
- **Description**: `~/.config/devshortcutcoach/config.toml` の読み書きを行う Config Manager を実装する。設計書 Section 7 に基づき、設定ファイルの初期生成、読み込み、更新を行う。API キーの Keychain 保存は Phase 2 用にインターフェースのみ用意する。
- **Acceptance Criteria**:
  - [ ] 初回起動時に `~/.config/devshortcutcoach/config.toml` がデフォルト値で生成される
  - [ ] `config.toml` から `[general]`, `[context]`, `[cheatsheet]` セクションを読み込める
  - [ ] 設定値の変更が `config.toml` に永続化される
  - [ ] 設定ファイルが壊れている場合、デフォルト値にフォールバックする（エラーログ出力）
  - [ ] `~/.config/devshortcutcoach/` ディレクトリが存在しない場合は自動作成する
  - [ ] Keychain への保存/取得のインターフェース（`store_api_key`, `get_api_key`）が定義されている
  - [ ] Tauri コマンド `get_settings` / `update_settings` がフロントエンドから呼び出せる

---

## T-011: 統合テスト + ビルド確認

- **Priority**: P1
- **Depends on**: T-001 〜 T-010（全チケット）
- **Estimated complexity**: M
- **Description**: 全機能を結合した状態での統合テスト、および `pnpm tauri build` によるリリースビルドの確認を行う。主要ユースケース（UC-1 〜 UC-4）のエンドツーエンド動作確認を含む。
- **Acceptance Criteria**:
  - [ ] `pnpm tauri build` が成功し、`.app` バンドルが生成される
  - [ ] 生成された `.app` を起動し、グローバルホットキーでウィンドウが表示される
  - [ ] UC-1: lazygit 使用中にホットキー → lazygit タブが自動選択 → ステージ操作系のショートカットが表示される
  - [ ] UC-2: neovim 使用中にホットキー → neovim タブが自動選択される
  - [ ] UC-3: tmux 使用中にホットキー → tmux タブが自動選択される
  - [ ] UC-4: ツールタブを手動切り替えして全ショートカット一覧が閲覧できる
  - [ ] 検索バーでインクリメンタルサーチが動作する（日本語・英語・キー表記）
  - [ ] 確認回数が表示・更新される
  - [ ] 設定画面で設定変更が保存・反映される
  - [ ] メモリ使用量が 100MB 以下である（常駐時）
  - [ ] ホットキー → ウィンドウ表示が 200ms 以下である
  - [ ] `cargo test` が全て PASS する
  - [ ] tmux 未起動時にクラッシュしない（graceful degradation）
