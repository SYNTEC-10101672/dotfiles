# 新機器建置指南

在全新機器上的完整建置流程，請依序執行每個步驟。

---

## 0. zsh 安裝

macOS 已預設使用 zsh，跳過此步驟。

**Ubuntu / Debian：**

```bash
sudo apt-get install -y zsh
chsh -s /usr/bin/zsh
```

**Arch Linux：**

```bash
sudo pacman -S zsh
chsh -s /usr/bin/zsh
```

重新登入後確認：

```bash
echo $SHELL  # should output /usr/bin/zsh
```

> **注意**：Powerlevel10k 需要 Nerd Font 才能正確顯示圖示。請在終端機 emulator 中安裝 Nerd Font 並設定為預設字型：
> - macOS iTerm2 / Ghostty：下載 [MesloLGS NF](https://github.com/romkatv/powerlevel10k#meslo-nerd-font-patched-for-powerlevel10k) 並在 Preferences > Profiles > Text 中設定
> - Linux terminal emulator：同上，或使用套件管理器安裝 `ttf-meslo-nerd-font-powerlevel10k`（Arch）

---

## 1. Clone Repository 並安裝 dotfiles

```bash
git clone <your-dotfiles-repo-url> ~/dotfiles
cd ~/dotfiles
make install
```

確認 symlink 狀態：

```bash
make check
```

---

## 2. 系統套件

使用系統套件管理器安裝以下套件：

- `jq` — JSON 處理器（herdr tab 自動命名與一般工具使用）
- `tig` — Git TUI 介面
- `ripgrep` — 快速 grep（Neovim Telescope 使用）
- `fzf` — 模糊搜尋（Tig 檔案選擇器使用）
- `fd` — 快速檔案搜尋（Neovim Telescope 使用）
- `curl` — HTTP 下載工具
- `git` — 版本控制
- `make` — 建置工具
- `bash-completion` — Bash tab 補全
- `python3` — 部分 LSP server 需要
- `sshpass` — 透過密碼 SSH（CNC 硬體控制腳本使用）
- `silversearcher-ag` — 快速全文搜尋（`ag` 指令，Neovim 備用搜尋工具）

安裝 gitleaks（OpenCode secret guard 使用；未安裝 gitleaks 時，OpenCode 的 guard plugin 會拒絕所有 AI 的 git commit（fail-closed），寧可擋掉也不讓防護靜默消失）：

```bash
# gitleaks（從 releases page 取得最新版本）
GITLEAKS_VER=<latest version from https://github.com/gitleaks/gitleaks/releases>
mkdir -p ~/.local/bin
curl -sL -o /tmp/gitleaks.tar.gz "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VER}/gitleaks_${GITLEAKS_VER}_linux_x64.tar.gz"
tar -xzf /tmp/gitleaks.tar.gz -C ~/.local/bin gitleaks
gitleaks version
```

確認 `~/.local/bin` 已加入 `PATH`，讓後續的 OpenCode guard plugin 能找到 gitleaks。

若系統套件版本過舊或不存在，`fzf` 可從 source 安裝：

```bash
git clone --depth 1 https://github.com/junegunn/fzf.git ~/.fzf
~/.fzf/install --bin
sudo ln -sf ~/.fzf/bin/fzf /usr/local/bin/fzf
```

若系統無 `fd` 套件，下載 musl 靜態 binary：

```bash
FD_VER=$(curl -s https://api.github.com/repos/sharkdp/fd/releases/latest | jq -r '.tag_name')
curl -L "https://github.com/sharkdp/fd/releases/download/${FD_VER}/fd-${FD_VER}-x86_64-unknown-linux-musl.tar.gz" \
  -o /tmp/fd.tar.gz
tar -xzf /tmp/fd.tar.gz -C /tmp/
sudo cp "/tmp/fd-${FD_VER}-x86_64-unknown-linux-musl/fd" /usr/local/bin/fd
```

若系統無 `ripgrep` 套件（如 Ubuntu 18.04），下載 musl 靜態 binary：

> **注意**：`rg` 必須是真正的 binary（不能只靠 shell function 或 alias 包裝），否則 Neovim 的 `executable()` 找不到它。

```bash
RG_VER=$(curl -s https://api.github.com/repos/BurntSushi/ripgrep/releases/latest | jq -r '.tag_name')
curl -L "https://github.com/BurntSushi/ripgrep/releases/download/${RG_VER}/ripgrep-${RG_VER}-x86_64-unknown-linux-musl.tar.gz" \
  -o /tmp/rg.tar.gz
tar -xzf /tmp/rg.tar.gz -C /tmp/
sudo cp "/tmp/ripgrep-${RG_VER}-x86_64-unknown-linux-musl/rg" /usr/local/bin/rg
```

---

## 3. nvm 與 Node.js

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
```

開新 terminal 或 `source ~/.zshrc`，然後：

```bash
nvm install 22
nvm use 22
nvm alias default 22
```

> **注意**：GitHub Copilot 需要 Node.js 22+，請勿安裝舊版 LTS（如 20.x）。
> glibc < 2.28 的系統（如 Ubuntu 18.04）無法執行 Node.js v18+，最高只能安裝 v16，但將無法使用 GitHub Copilot。

驗證：

```bash
node --version
npm --version
```

---

## 4. bun runtime

```bash
curl -fsSL https://bun.sh/install | bash
```

開新 terminal 或 `source ~/.zshrc`。


驗證：

```bash
bun --version
```

---

## 5. Neovim

若系統套件版本為 0.9+，可直接使用套件管理器安裝。否則從 GitHub 官方 release 安裝：

```bash
# glibc 2.28+（如 Ubuntu 22.04）— 使用 v0.10+，tarball 名稱為 nvim-linux-x86_64
curl -L https://github.com/neovim/neovim/releases/download/v0.10.4/nvim-linux-x86_64.tar.gz \
  -o /tmp/nvim-linux64.tar.gz
sudo tar -xzf /tmp/nvim-linux64.tar.gz -C /opt/
sudo ln -sf /opt/nvim-linux-x86_64/bin/nvim /usr/local/bin/nvim
```

```bash
# glibc 2.17+（如 Ubuntu 18.04）— 最高只能裝 v0.9.x，tarball 名稱為 nvim-linux64
curl -L https://github.com/neovim/neovim/releases/download/v0.9.5/nvim-linux64.tar.gz \
  -o /tmp/nvim-linux64.tar.gz
sudo tar -xzf /tmp/nvim-linux64.tar.gz -C /opt/
sudo ln -sf /opt/nvim-linux64/bin/nvim /usr/local/bin/nvim
```

> **注意**：Neovim v0.10+ 需要 glibc 2.28+。Ubuntu 18.04（glibc 2.27）最高只能安裝 v0.9.x。

安裝後，開啟 Neovim 並安裝 plugins：

```bash
nvim +PlugInstall +qall
```

驗證：

```bash
nvim --version
```

---

## 6. atuin

atuin 是 shell history 管理工具，使用官方腳本安裝：

```bash
curl --proto '=https' --tlsv1.2 -LsSf https://setup.atuin.sh | sh
```

開啟新 terminal 讓 atuin 生效（`.zshrc` 會自動載入）。

驗證：

```bash
~/.atuin/bin/atuin --version
```

---

## 7. opencode

需先安裝 Node.js（步驟 3）。透過 npm 全域安裝（v2；若機器上留有 v1 的 `opencode-ai` 套件，先 `sudo npm uninstall -g opencode-ai`）：

```bash
sudo npm install -g @opencode/cli
```

建立設定 symlink（`opencode.json`、`package.json`、`AGENTS.md`、`commands/`、`skills/`、`plugins/` 透過 `make opencode` 部署到 `~/.config/opencode/`）：

```bash
make opencode
```

> **注意**：唯一 plugin 是 repo 自帶的 local plugin `guard.ts`（Secret Guard，經 `plugins/` symlink 部署），無 npm plugin 需下載；`package.json` 的 `@opencode/plugin` 是它的 SDK 依賴。session 預設 model 由 `opencode.json` 的 top-level `model` 決定；升級 model 只改那一行，本文件不重複記版本號。在 repo 的 `opencode/` 目錄下可跑 `bun run typecheck`（tsc --noEmit）與 `bun test`（guard.ts 的單元與 gitleaks integration 測試）。

驗證：

```bash
opencode --version
```

---

## 8. herdr

herdr 是主力終端（terminal workspace manager）。使用官方安裝腳本安裝（發佈為 release binary，裝到 `~/.local/bin/herdr`，無套件管理器 release；腳本會下載並驗證 SHA-256）：

```bash
curl -fsSL https://herdr.dev/install.sh | sh
```

確認 `~/.local/bin` 已加入 `PATH`（同 gitleaks）。之後的版本更新用內建指令 `herdr update`（stable channel）。

部署 repo 的 herdr 設定（`config.toml` → `~/.config/herdr/config.toml`、`shell.zsh` → `~/.config/herdr/shell.zsh`）：

```bash
make herdr
```

`shell.zsh` 是 tab 自動命名整合（見 ADR-0003），由 `.zshrc` 自動 source，只在 herdr pane 內生效、其他 shell 環境自動 no-op；部署後開新 terminal 即可。

驗證：

```bash
herdr --version
```

### Agent-state integration

herdr sidebar 的 agent 狀態（working/idle）預設來自 fallback 螢幕偵測。安裝 herdr 的 agent-state integration 後，OpenCode 透過 plugin 主動回報 lifecycle 狀態，偵測升級為即時回報。

新機器的安裝順序：先跑 `make install`（或至少 `make opencode` 與 `make copilot`）deploy symlink，再跑整合安裝：

```bash
herdr integration install opencode
```

順序不可對調的原因：`cli.json` 的 `plugins` 設定含 `"./herdr-opencode"`，指向只有整合安裝才會建立的目錄。只跑 `make opencode` 時，這個設定指向不存在的路徑，直到整合安裝跑完才成立。

此指令會在 `~/.config/opencode/` 寫入 integration 檔案，兩類歸屬不同：

- 隨 repo 佈署：`plugins/herdr-agent-state.js`（agent-state plugin，`plugins/` 為整目錄 symlink，檔案由此 repo 管理）與 `cli.json` 的 `plugins` 設定（repo 側 pointer，已 commit）。
- machine-local：`herdr-opencode/`（TUI session 整合）與 `tui.jsonc`，由指令在本機建立，不進 repo。

`cli.json` 經 symlink 部署後，`herdr integration install opencode` 直接透過 symlink 編輯 repo 檔案，因此 committed pointer 與 machine-local 檔案保持同步，兩邊不會漂移。

部署 Copilot CLI 的機器（已跑 `make copilot`）另裝 Copilot 版：hook 寫入 `~/.copilot/hooks/`（machine-local），`copilot-settings.json` 的 SessionStart hook 隨 repo 佈署：

```bash
herdr integration install copilot
```

已知限制：`copilot-settings.json` 的 SessionStart hook 指向 `/home/<user>/.copilot/hooks/herdr-agent-state.sh`，是絕對路徑且含使用者名稱。在新機器或不同 username 下，重跑 `herdr integration install copilot` 即可改寫成正確路徑。此 repo 為單人使用，不將該路徑改為可攜式。

驗證：

```bash
herdr integration status
```

`opencode`（與有裝的 `copilot`）顯示 `current (v…)` 即已安裝。此後新開的 OpenCode session 在 herdr pane 內執行時，sidebar 狀態即時反映 working/idle。

---

## 9. ~/.env 設定

複製範本並填入 credentials：

```bash
cp ~/dotfiles/env.example ~/.env
nano ~/.env
chmod 600 ~/.env
source ~/.zshrc
```

各變數說明請直接參考 `env.example` 中的註解。

---

## 10. 選用 — .NET SDK 與 OmniSharp（C# 開發）

### .NET SDK

```bash
curl -sSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 6.0
curl -sSL https://dot.net/v1/dotnet-install.sh | bash /dev/stdin --channel 8.0
```

PATH 已由 `.zshrc` 管理，開新 terminal 即生效。


### OmniSharp（Neovim C# LSP）

需先安裝 .NET SDK（上方步驟）：

```bash
curl -L https://github.com/OmniSharp/omnisharp-roslyn/releases/latest/download/omnisharp-linux-x64-net6.0.zip \
  -o /tmp/omnisharp.zip
mkdir -p ~/.omnisharp
unzip -o /tmp/omnisharp.zip -d ~/.omnisharp/
chmod +x ~/.omnisharp/OmniSharp
ln -sf ~/.omnisharp/OmniSharp ~/.omnisharp/omnisharp
```

> **注意**：release zip 內的執行檔名為 `OmniSharp`（大寫 O），Neovim config 期望路徑為 `~/.omnisharp/omnisharp`，故需建立 symlink。
> 安裝後在 C# 專案目錄執行一次 `dotnet build`（或 `dotnet restore`），讓 NuGet 還原 packages，OmniSharp 才能正確解析專案。

---

## 11. 驗證

執行 `make check` 確認 symlink 狀態：

```bash
make check
```

確認所有必要工具已安裝：

```bash
for cmd in bash git make nvim jq curl fzf tig rg fd ag node python3 opencode sshpass gitleaks herdr; do
  command -v $cmd &>/dev/null && echo "✓ $cmd" || echo "✗ $cmd: NOT FOUND"
done
# atuin 安裝在 ~/.atuin/bin/，需開新 terminal 或 source ~/.zshrc 後才能查到
~/.atuin/bin/atuin --version &>/dev/null && echo "✓ atuin" || echo "✗ atuin: NOT FOUND"
```

確認選用工具（若有安裝）：

```bash
~/.dotnet/dotnet --version &>/dev/null && echo "✓ dotnet" || echo "✗ dotnet: NOT INSTALLED (optional)"
~/.omnisharp/omnisharp --version &>/dev/null && echo "✓ omnisharp" || echo "✗ omnisharp: NOT INSTALLED (optional)"
```
