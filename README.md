# dotfiles

個人化開發環境設定檔，包含 Bash、Vim、Git 和 opencode 的配置。

## 功能特色

- 🎨 **Bash**: 自訂提示符（支援 Git 狀態顯示）、別名、環境變數
- ⚡ **Neovim**: 完整的 Neovim 開發環境（包含 LSP、NERDTree、CtrlP 等），向後相容 Vim
- 🔧 **Git**: 顏色配置、別名、自動 rebase
- 📊 **Tig**: Git 文字介面工具，支援美化的 commit graph 和 vim 風格操作
- 🖥️ **Herdr**: 主力終端（terminal workspace manager for AI coding agents），tab bar 底部化、hostname/日期時間顯示、tab 自動命名、`alt+j`/`alt+k` 翻頁
- 🖥️ **opencode**: AI 編程工具設定（`opencode.json`、`cli.json`、全域指示檔 `AGENTS.md`、commands、skills、plugins）
- 🤖 **Copilot CLI**: 與 OpenCode 共用 `opencode/` 同一份設定（instructions、skills、commands、MCP、Secret Guard），以 symlink 部署到 `~/.copilot/`

## 快速安裝

```bash
# 克隆 repository
git clone <your-repo-url> ~/dotfiles
cd ~/dotfiles

# 安裝所有設定
make install

# 安裝 fzf（Tig 檔案選擇器需要）
git clone --depth 1 https://github.com/junegunn/fzf.git ~/.fzf
~/.fzf/install --bin

# 或使用 make 查看所有可用指令
make help
```

## 詳細安裝

### 1. 克隆 Repository

```bash
git clone <your-repo-url> ~/dotfiles
cd ~/dotfiles
```

### 2. 安裝設定檔

```bash
# 完整安裝
make install

# 或分別安裝個別模組
make bashrc    # 安裝 Bash 設定
make nvim      # 安裝 Neovim 設定
make opencode  # 安裝 opencode 設定
make git       # 安裝 Git 設定
make tig       # 安裝 Tig 設定
make herdr     # 安裝 Herdr 設定（主力終端）
make copilot   # 安裝 Copilot CLI user-level 設定到 ~/.copilot/
```

## Makefile 指令

| 指令 | 說明 |
|------|------|
| `make install` | 安裝所有設定檔 |
| `make check` | 檢查安裝狀態 |
| `make uninstall` | 移除所有符號連結 |
| `make help` | 顯示說明 |

## 專案結構

```
dotfiles/
├── .aliases              # Bash 別名
├── .bashrc               # Bash 環境設定
├── .bash_profile         # Bash 啟動設定
├── .bash_prompt          # 自訂提示符（含 Git 狀態）
├── .gitconfig            # Git 設定
├── .gitignore_global     # Git 全域忽略檔案
├── .gitignore            # 本專案忽略檔案
├── .tigrc                # Tig 設定檔（Git 文字介面）
├── herdr/                # herdr 設定目錄（主力終端）
│   ├── config.toml       # herdr 設定檔（symlink 到 ~/.config/herdr/config.toml）
│   └── shell.zsh         # tab 自動命名 shell integration（symlink 到 ~/.config/herdr/shell.zsh，由 .zshrc source）
├── nvim/                 # Neovim 設定目錄
│   ├── vimrc             # 主設定檔
│   ├── init.vim          # Neovim 進入點（指向 vimrc）
│   ├── plugin/           # 插件設定
│   ├── colors/           # 配色方案
│   └── autoload/         # vim-plug 套件管理器
├── AGENTS.md             # 專案層級指令（opencode project instructions）
├── opencode/             # opencode 設定（symlink 到 ~/.config/opencode/）
│   ├── AGENTS.md         # 全域指示檔（部署為 ~/.config/opencode/AGENTS.md）
│   ├── opencode.json     # 主設定（v2 permissions array、top-level model、explore/title cheap model；見 ADR-0008）
│   ├── cli.json          # terminal client 偏好（theme、diffs、session 顯示；部署為 ~/.config/opencode/cli.json）
│   ├── mcp-config.copilot.json # Copilot MCP 設定（symlink 到 ~/.copilot/mcp-config.json）
│   ├── copilot-settings.json   # Copilot 權限設定（sandbox read-deny；symlink 到 ~/.copilot/settings.json）
│   ├── hooks/                  # Copilot hooks（guard-staged-scan：gitleaks staged 掃描 + fail-closed）
│   ├── package.json      # local plugin SDK 依賴與測試工具（guard.ts 用）
│   ├── tsconfig.json     # 型別檢查設定（tsc --noEmit）
│   ├── commands/         # slash commands（commit、writing 系列、grill 系列、matt workflow：to-spec、to-tickets、implement；user-only 入口 setup-matt-pocock-skills、handoff、teach、wayfinder、improve-codebase-architecture、retro、wait-what、implement-spec、to-questionnaire、show-me（humanlayer 來源）為自包含 command，工作流內容直接內聯於 command 檔）
│   ├── skills/           # skills（matt 系列：grilling、domain-modeling、writing-for-agents、code-review、tdd、codebase-design、prototype、diagnosing-bugs、research）
│   ├── tests/            # guard.ts 測試（bun test；不隨 make opencode 部署）
│   ├── VENDORED.md       # vendor 基準線記錄（matt 系列、humanlayer 系列；upstream 版本、包裝形式、客製摘要；見 ADR-0001/0004）
│   └── plugins/          # opencode native plugins（guard.ts：金鑰洩漏防護：gitleaks staged 掃描 + fail-closed）
├── scripts/              # 一般工具腳本
│   └── ...
├── docs/                 # 文件目錄
│   ├── SETUP.md          # 新機器完整建置指南
│   └── ENV_SETUP.md      # 環境變數設定指南
├── Makefile              # 安裝管理腳本
└── README.md             # 本說明文件
```

## Bash 設定

### 特色功能

- **Git 狀態顯示**: 提示符自動顯示當前分支、未提交變更
- **彩色 ls**: 根據檔案類型顯示不同顏色
- **Tab 補全**: 不區分大小寫的自動補全
- **中文支援**: 預設 UTF-8 編碼，支援 fcitx 輸入法
- **NVM 支援**: Node.js 版本管理工具自動載入

### 自訂設定

可在 `~/.bashrc.local` 加入個人專屬設定（不會被版本控制）

```bash
# ~/.bashrc.local
export MY_CUSTOM_VAR="value"
alias my_alias="command"
```

## Neovim 設定

### 已安裝插件

- **vim-airline**: 美化狀態列
- **NERDTree**: 檔案瀏覽器
- **CtrlP**: 模糊檔案搜尋
- **LanguageClient-neovim**: LSP 支援（C/C++）
- **vim-gitgutter**: Git 變更顯示
- **tagbar**: 程式碼大綱瀏覽
- **vim-snipmate**: 程式碼片段
- **GitHub Copilot**: AI 程式碼助手
- **OmniSharp**: C# 語言伺服器
- **EditorConfig**: 統一程式碼風格
- 更多插件請參考 `nvim/vimrc`

### 首次使用

```bash
# 開啟 Neovim 並安裝插件
nvim
:PlugInstall
```

### 常用快捷鍵

- `,` - Leader 鍵
- `jj` / `11` - 退出插入模式（ESC 替代）
- `<F2>` / `22` - 切換 NERDTree
- 詳細快捷鍵設定請參考 `nvim/plugin/keymappings.vim`

### 配置結構

```
nvim/                       # Neovim 配置目錄
├── vimrc                   # 主配置檔
├── init.vim                # Neovim 進入點（指向 vimrc）
├── plugin/                 # 插件配置
│   ├── keymappings.vim     # 快捷鍵設定
│   ├── appearance.vim      # 外觀設定
│   ├── copilot.vim         # Copilot 設定
│   └── ...
├── colors/                 # 配色方案
└── plugged/                # 插件安裝目錄
```

安裝後：
- Neovim 配置：`~/.config/nvim/` → `dotfiles/nvim/`

## Herdr 設定

herdr 是[主力終端](https://herdr.dev)（terminal workspace manager for AI coding agents），也是唯一受組態的終端——tmux 模組已退役（見 [ADR-0006](docs/adr/0006-remove-tmux-module.md)，回退路徑 = git history）。

### 特色功能

- **Tab bar 底部化**: tab row 位於 terminal panes 下方（`ui.tab_bar_position = "bottom"`），右側顯示 hostname 與日期時間（`ui.tab_bar_right` structured entries）
- **`alt+j` / `alt+k` 翻頁**: 把 PageDown / PageUp 送給聚焦 pane，供無翻頁鍵的鍵盤使用。經 `[[keys.command]]`（type shell）+ `herdr pane send-text` 送 terminal escape sequence 實作（`herdr pane send-keys` 在 0.9.3 無 page key 名稱）
- **Native agent observation**: herdr 內建 agent 偵測（detection manifests + sidebar rollup），sidebar 直接顯示 opencode 的 working/idle/blocked 狀態；tmux 時代的 `@claude_state` + notify scripts 管線已移除，herdr 原生觀測為唯一來源
- **Tab 自動命名**: pane 內執行指令時，tab 名自動改為指令第一個 word（`nvim config.toml` → `nvim`）；回到 prompt 顯示 `shell`；`zsh`/`bash`/`sh` 一律顯示 `shell`。手動改名（如 `prefix+shift+t`）後自動命名讓道，鎖定至 tab 關閉。實作於 `herdr/shell.zsh`（zsh preexec/precmd hooks + `herdr tab rename`），經 `.zshrc` 一行 source 載入；以 `HERDR_TAB_ID` 自我守門，非 herdr 環境零副作用。見 [ADR-0003](docs/adr/0003-herdr-tab-autonaming-shell-hooks.md)
- **主題與通知**: theme gruvbox（部署後經 herdr Settings 變更，2026-10-02）、status indicators dots、toast delivery off

### Keybindings

prefix 為 `ctrl+b`。採納 herdr 原生 keybinding，僅翻頁自建（keybinding 決策見 [ADR-0002](docs/adr/0002-herdr-replaces-tmux-primary-terminal.md)；tmux 模組退役見 [ADR-0006](docs/adr/0006-remove-tmux-module.md)）。tab 是 workspace 內的分頁；workspace 是 sidebar 的專案空間。

| 操作 | herdr |
|------|-------|
| Pane 切換 | `prefix` + `h/j/k/l` |
| 新 tab | `prefix` + `c` |
| Tab 切換 | `prefix` + `1..9`、`prefix` + `n` / `p` |
| 關閉 tab | `prefix` + `shift+x` |
| 垂直分割 | `prefix` + `v` |
| 水平分割 | `prefix` + `minus` |
| Pane zoom | `prefix` + `z` |
| Copy mode | `prefix` + `[` |
| Workspace 切換 | `prefix` + `w`（picker，`j`/`k` 導覽）、`prefix` + `g`（goto，內建 `j`/`k`） |
| 翻頁 | `alt+j` / `alt+k`（自訂 `[[keys.command]]`） |

### 常用指令

```bash
# 安裝 / 更新 herdr 設定（symlink 到 ~/.config/herdr/config.toml）
make herdr

# 驗證設定檔（指向 repo 檔離線驗證，不碰 live config）
HERDR_CONFIG_PATH=~/personal/dotfiles/herdr/config.toml herdr config check

# 修改設定後通知運行中的 server 生效
herdr server reload-config
```

### 本地自訂設定

設定檔由 repo 管理（symlink）；`herdr config reset-keys` 會直接改寫 `~/.config/herdr/config.toml`（即 repo 檔案），使用前請先確認 symlink 指向與 git 狀態。

## Tig 設定

### 特色功能

- **美化的 commit graph**: 視覺化顯示分支和合併歷史
- **Vim 風格操作**: 使用 hjkl 和其他 vim 按鍵移動
- **Vimdiff 整合**: 按 `D` 鍵即可使用 vimdiff 查看差異（已整合 Git difftool）
- **多視圖切換**: 快速在 main、diff、log、tree、blame 等視圖間切換
- **互動式操作**: 支援 stage、unstage、commit 等 Git 操作
- **滑鼠支援**: 可使用滑鼠點擊和滾動
- **自訂快捷鍵**: 針對常用操作設定便捷按鍵

### 常用指令

```bash
# 啟動 tig (檢視所有 commit)
tig

# 檢視特定檔案的歷史
tig <檔案名稱>

# 檢視特定分支
tig <分支名稱>

# 檢視 diff
tig show <commit>

# 檢視當前變更
tig status
```

### 常用快捷鍵

在 tig 介面中：

**視圖切換：**
- `m` - main view (commit 歷史)
- `d` - diff view (差異檢視)
- `l` - log view (詳細日誌)
- `t` - tree view (檔案樹)
- `b` - blame view (逐行追蹤)
- `s` - status view (工作區狀態)

**Vim 風格移動：**
- `h` / `j` / `k` / `l` - 左/下/上/右移動
- `g` / `G` - 跳到第一行 / 最後一行
- `<Space>` - 向下翻頁
- `<Ctrl-d>` / `<Ctrl-u>` - 半頁捲動
- `<Ctrl-f>` / `<Ctrl-b>` - 整頁捲動

**互動式檔案選擇與 Vimdiff 整合：**
- `M` (main view) - 標記當前 commit
- `D` (main view) - 顯示檔案選擇器，選擇要用 vimdiff 查看的檔案
  - 沒有標記 commit：查看當前 commit 的變更
  - 有標記 commit：比對標記的 commit 與當前 commit
  - `j`/`k` - 上下移動（vim 風格）
  - `/` - 進入搜尋模式（模糊搜尋檔案）
  - `Enter` - 選擇檔案開啟 vimdiff
  - `ESC` - 退出回到 tig
- `Ctrl-M` (main view) - 顯示目前標記的 commit
- `Ctrl-X` (main view) - 清除標記的 commit
- `D` (diff view) - 使用 vimdiff 查看當前檔案差異
- `D` (log view) - 使用 vimdiff 查看 commit 差異
- `D` (status view) - 使用 vimdiff 比較工作區變更

**其他操作：**
- `q` - 退出當前視圖
- `/` - 搜尋
- `<F5>` - 重新整理
- `E` - 使用編輯器開啟檔案

### 進階功能

配置檔案支援：
- UTF-8 字元的美化 graph 顯示（可切換為 ASCII 模式）
- 自訂顏色主題
- 相對時間顯示
- 忽略空白變更
- 外部編輯器整合
- **互動式檔案選擇器**：使用 fzf 提供流暢的檔案選擇體驗
  - 支援 vim 風格的 j/k 移動
  - 模糊搜尋快速過濾檔案
  - 顯示變更統計（新增/刪除行數）

**檔案選擇器工作流程：**
1. 在 tig 中瀏覽 commit 歷史
2. 按 `M` 標記一個 commit（可選）
3. 移動到另一個 commit（或停留在同一個）
4. 按 `D` 顯示檔案列表
5. 用 `j`/`k` 或 `/` 搜尋選擇檔案
6. 按 `Enter` 開啟 vimdiff
7. 看完自動回到檔案列表，繼續選擇或按 `ESC` 退出

詳細設定請參考 `.tigrc` 和 `scripts/tig-diff-selector.sh`

## Git 設定

### 特色功能

- **彩色輸出**: diff、status、branch 都有顏色標示
- **自動 rebase**: pull 時自動 rebase
- **Vimdiff**: 使用 Vim 作為 diff 工具
- **自動 stash**: rebase 時自動儲藏變更

### 個人化設定

請修改 `.gitconfig` 中的使用者資訊：

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Copilot CLI 設定

`make copilot` 把 `opencode/` 的設定以 symlink 部署到 `~/.copilot/`：

- `~/.copilot/copilot-instructions.md` ← `opencode/AGENTS.md`（全域指示檔）
- `~/.copilot/mcp-config.json` ← `opencode/mcp-config.copilot.json`（Notion MCP）
- `~/.copilot/settings.json` ← `opencode/copilot-settings.json`（sandbox read-deny：敏感檔案的讀取封鎖）
- `~/.copilot/hooks/guard-staged-scan.{json,ts}`：Secret Guard staged 掃描移植為 Copilot hook（gitleaks，fail-closed）
- `~/.copilot/skills/<name>/` ← `opencode/skills/<name>/`（10 個 skills，整目錄共用）
- `~/.copilot/skills/<name>/SKILL.md` ← `opencode/commands/<name>.md`（21 個 commands 以 skills 形式部署，內容零修改）

單一 source 原則：`opencode/` 原生檔是唯一內容來源，Copilot 側一律 symlink，不產生內容副本。修改一律回 `opencode/` 原檔，兩個 harness 同步生效；不要直接編輯 `~/.copilot/` 下的檔案。已知限制：Copilot 的 deny wildcard 不支援 re-allow，`*.env.example` 相對 OpenCode 側會被過度封鎖；guard hook 在 Copilot 側的 timeout 是 fail-open — gitleaks 掃描超過 `timeoutSec`（30s）時 Copilot 會走正常權限流程而非擋下（script 內的 gitleaks 未安裝 / 掃描錯誤仍是 fail-closed）。`~/.copilot/settings.json` 以 repo 管理的 symlink 整檔部署 — 首次 `make copilot` 前既有個人 Copilot settings.json 需先手動備份 / 合併（Makefile 遇非 symlink 檔案只會警告，不會覆蓋）。

## 解除安裝

```bash
# 移除所有符號連結
make uninstall
```

## 環境需求

- Bash 4.0+
- **Neovim 0.6+**
- Git 2.0+
- Tig 2.0+（可選，用於 Git 圖形介面）
- herdr 0.9.3+（主力終端，唯一受組態的 terminal multiplexer；`alt+j`/`alt+k` 翻頁與 tab 自動命名依賴 jq）
- fzf（必需，用於 Tig 互動式檔案選擇器）
- jq（必需，JSON 處理器 — herdr tab 自動命名與一般工具使用）
- gitleaks（必需，OpenCode 與 Copilot secret guard 掃描；未安裝時 AI 的 git commit 會被 fail-closed 擋下）

新機器完整建置指引請參考 [docs/SETUP.md](docs/SETUP.md)。


## 問題排除

### fzf 未安裝

如果在使用 tig 按 `D` 時看到 `fzf not found` 錯誤：

```bash
# 安裝 fzf 到使用者目錄
git clone --depth 1 https://github.com/junegunn/fzf.git ~/.fzf
~/.fzf/install --bin

# 或使用系統套件管理器（需要 sudo）
sudo apt-get install fzf  # Ubuntu/Debian
```

### Bash bind 警告

如果看到 `bind: warning: line editing not enabled` 警告，這是正常的非互動式 shell 執行結果，不影響功能。

### Neovim 插件安裝失敗

```bash
# 手動安裝 vim-plug
curl -fLo ~/.config/nvim/autoload/plug.vim --create-dirs \
    https://raw.githubusercontent.com/junegunn/vim-plug/master/plug.vim

# 重新安裝插件
nvim +PlugInstall +qall
```

### Neovim 找不到配置

確保 symlink 正確建立：
```bash
# 檢查安裝狀態
make check

# 重新安裝 neovim 配置
make nvim
```

### 符號連結權限問題

確保有權限寫入 `$HOME` 目錄：
```bash
ls -la ~/ | grep -E "\.(bashrc|vimrc|gitconfig)"
```

## 貢獻

歡迎提交 Issue 和 Pull Request！

## 授權

MIT License
