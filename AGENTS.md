# dotfiles

Personal development environment configurations managed via Makefile and symlinks.

## Deployment

```bash
make install   # Install all dotfiles
make check     # Verify symlink status
make uninstall # Remove symlinks
```

Individual modules: `make bashrc`, `make nvim`, `make opencode`, `make git`, `make tig`, `make herdr`, `make copilot`, `make scripts`

## Architecture

Each config module (bash, nvim, git, tig, herdr, opencode, copilot) has its own Makefile target that creates symlinks from this repo to the appropriate location in `$HOME`. The herdr module (`herdr/config.toml` → `~/.config/herdr/config.toml`, plus `herdr/shell.zsh` → `~/.config/herdr/shell.zsh`, a tab auto-naming integration sourced by `.zshrc` that self-guards on `HERDR_TAB_ID`; see ADR-0003) is the only configured terminal; the tmux module is retired (superseded by `docs/adr/0006-remove-tmux-module.md`, rollback path = git history). The `opencode/` directory contains all opencode settings (`opencode.json` in native v2 shape with top-level `model` pinned and ordered `permissions` rules, `cli.json` (terminal client settings), `package.json`, the global instruction file `AGENTS.md`, `commands/`, `skills/`, `plugins/`) deployed as symlinks to `~/.config/opencode/`, plus `opencode-quota/quota-toast.jsonc` deployed as a single-file symlink under the real `~/.config/opencode/opencode-quota/` directory (the OmO scheduling layer stays retired per `docs/adr/0007-remove-omo-and-quota-plugin.md`, rollback path = git history; the quota plugin is re-adopted exact-pinned per `docs/adr/0010-readopt-opencode-quota-plugin.md`). The repo root `AGENTS.md` (this file) is the project-level instruction file for this repo.

## Copilot Deployment

`make copilot` deploys the `opencode/` sources to Copilot CLI's user-level location (`~/.copilot/`) as symlinks: `AGENTS.md` → `~/.copilot/copilot-instructions.md`, `mcp-config.copilot.json` → `~/.copilot/mcp-config.json`, `copilot-settings.json` → `~/.copilot/settings.json`, `hooks/guard-staged-scan.{json,ts}`, the 11 `skills/` directories, and the 21 `commands/*.md` as `~/.copilot/skills/<name>/SKILL.md` (zero content change; no thin-wrapper fallback was needed — name-frontmatter acceptance verified via `copilot skill list`, which lists all deployed skills and commands under Personal skills with their frontmatter names and descriptions). The Secret Guard port lands as sandbox read-deny paths in `copilot-settings.json` plus a `preToolUse` gitleaks staged-scan hook.

`opencode/` is the single source of truth for user-level config. Make changes in the `opencode/` originals (including `opencode/mcp-config.copilot.json` and `opencode/copilot-settings.json`); Copilot-side files are symlinks — do not edit them directly. Known limitation: Copilot deny wildcards have no re-allow, so `*.env.example` is over-blocked relative to the OpenCode side.

## New Machine Setup

When setting up a new machine, follow the complete step-by-step guide in [`docs/SETUP.md`](docs/SETUP.md). It covers system packages, language runtimes, opencode, environment variables, and verification.

## Adding a New Module

1. Add config files to this repo
2. Add a Makefile target that creates symlinks to `$HOME`
3. Add the target name to `install` and `.PHONY`
4. Update `check` and `uninstall` targets
5. Update this file and README.md

## Agent skills

### Teaching workspace

herdr 教學工作區（`/teach` command）位於 `docs/teach-herdr/`：MISSION.md、RESOURCES.md、NOTES.md、`lessons/`、`reference/`、`learning-records/`、`assets/`。執行 `/teach` 時以該目錄為 teaching workspace root（非 repo root）。

### Issue tracker

Issues are tracked as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the repo root, ADRs in `docs/adr/`. See `docs/agents/domain.md`.
