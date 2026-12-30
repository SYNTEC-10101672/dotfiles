SHELL := bash

ROOT_DIR:=$(shell dirname $(realpath $(firstword $(MAKEFILE_LIST))))

OPENCODE_ITEMS := commands skills AGENTS.md opencode.json cli.json package.json plugins

# Nested single-file item: the opencode-quota dir stays a real directory
# (it may later hold other providers' secret files), so only the config
# file inside it is symlinked.
QUOTA_ITEM := opencode-quota/quota-toast.jsonc

HERDR_ITEMS := config.toml shell.zsh

# Copilot CLI user-level items as src:dst pairs, both relative to their roots
# (repo opencode/ and ~/.copilot/). Markdown files are symlinked from the
# opencode/ source of truth; no content copies on the Copilot side.
# settings.json is repo-managed (sandbox read-deny list, derived from
# opencode.json permissions). Copilot deny wildcards have no re-allow, so
# *.env.example is over-blocked relative to the OpenCode side. The Secret
# Guard staged-scan hook ships as hooks/*.json (hook registration) plus the
# standalone script it invokes.
COPILOT_ITEMS := AGENTS.md:copilot-instructions.md mcp-config.copilot.json:mcp-config.json copilot-settings.json:settings.json hooks/guard-staged-scan.json:hooks/guard-staged-scan.json hooks/guard-staged-scan.ts:hooks/guard-staged-scan.ts

# Personal skills: whole opencode/skills/<name>/ directories are symlinked
# unmodified to the Copilot personal skills location (~/.copilot/skills/).
# pstack skills embed OpenCode-specific machinery (session export CLI,
# skill-tool forwarding) and are excluded from the Copilot mirror.
PSTACK_SKILL_DIRS := show-me-your-work create-verification-skill maintain-verification-skill
COPILOT_SKILL_DIRS := $(filter-out $(PSTACK_SKILL_DIRS),$(notdir $(wildcard opencode/skills/*)))

# Commands as Copilot personal skills: each opencode/commands/<name>.md is
# deployed as a directory plus a SKILL.md file symlink (mkdir + ln), per the
# spec's file mapping. No command name collides with a skill directory above.
# pstack wrapper commands forward to the excluded skills above.
PSTACK_COMMANDS := $(PSTACK_SKILL_DIRS:%=%.md)
COPILOT_COMMANDS := $(filter-out $(PSTACK_COMMANDS),$(notdir $(wildcard opencode/commands/*.md)))

.PHONY: all install bashrc zshrc nvim opencode git tig herdr copilot scripts uninstall check help

all: install

help:
	@echo "Dotfiles Management"
	@echo ""
	@echo "Usage:"
	@echo "  make install   - Install all dotfiles"
	@echo "  make uninstall - Remove symlinks"
	@echo "  make check     - Check installation status"
	@echo ""
	@echo "Individual targets:"
	@echo "  make zshrc     - Install zsh configuration (symlinks + clone p10k/plugins)"
	@echo "  make bashrc    - Install bash configuration (legacy, not in install)"
	@echo "  make nvim      - Install neovim configuration"
	@echo "  make opencode  - Install OpenCode configuration (opencode.json, cli.json, package.json, AGENTS.md, commands/, skills/, plugins/, opencode-quota/quota-toast.jsonc)"
	@echo "  make git       - Install git configuration"
	@echo "  make tig       - Install tig configuration"
	@echo "  make herdr     - Install herdr configuration (primary terminal)"
	@echo "  make copilot   - Install Copilot CLI user-level configuration (instructions, mcp-config.json, settings.json read-deny, secret guard staged-scan hook, skills/, commands as skills/)"
	@echo "  make scripts   - Install utility scripts to ~/bin"

install: zshrc nvim opencode git tig herdr copilot scripts
	@echo "✓ Dotfiles installed successfully"

zshrc:
	@echo "Installing zsh configuration..."
	@ln -sf $(ROOT_DIR)/.aliases $(HOME)/.aliases
	@ln -sf $(ROOT_DIR)/.zshrc $(HOME)/.zshrc
	@ln -sf $(ROOT_DIR)/.p10k.zsh $(HOME)/.p10k.zsh
	@[ -d $(HOME)/powerlevel10k ] || git clone --depth=1 https://github.com/romkatv/powerlevel10k.git $(HOME)/powerlevel10k
	@mkdir -p $(HOME)/.zsh
	@[ -d $(HOME)/.zsh/zsh-autosuggestions ] || git clone --depth=1 https://github.com/zsh-users/zsh-autosuggestions $(HOME)/.zsh/zsh-autosuggestions
	@[ -d $(HOME)/.zsh/zsh-syntax-highlighting ] || git clone --depth=1 https://github.com/zsh-users/zsh-syntax-highlighting $(HOME)/.zsh/zsh-syntax-highlighting
	@echo "✓ Zsh configuration installed"

bashrc:
	@echo "Installing bash configuration..."
	@ln -sf $(ROOT_DIR)/.aliases $(HOME)/.aliases
	@ln -sf $(ROOT_DIR)/.bashrc $(HOME)/.bashrc
	@ln -sf $(ROOT_DIR)/.bash_profile $(HOME)/.bash_profile
	@ln -sf $(ROOT_DIR)/.bash_prompt $(HOME)/.bash_prompt
	@echo "✓ Bash configuration installed"

nvim:
	@echo "Installing neovim configuration..."
	@mkdir -p $(HOME)/.config
	@ln -sfn $(ROOT_DIR)/nvim $(HOME)/.config/nvim
	@echo "✓ Neovim configuration installed"
	@echo "  Note: Configuration stored in $(ROOT_DIR)/nvim/"

opencode:
	@echo "Installing OpenCode configuration..."
	@[ -L "$(HOME)/.config/opencode" ] && rm "$(HOME)/.config/opencode" || true
	@mkdir -p $(HOME)/.config/opencode
	@ln -sfn $(ROOT_DIR)/opencode/commands $(HOME)/.config/opencode/commands
	@ln -sfn $(ROOT_DIR)/opencode/skills $(HOME)/.config/opencode/skills
	@ln -sf $(ROOT_DIR)/opencode/AGENTS.md $(HOME)/.config/opencode/AGENTS.md
	@ln -sf $(ROOT_DIR)/opencode/opencode.json $(HOME)/.config/opencode/opencode.json
	@ln -sf $(ROOT_DIR)/opencode/cli.json $(HOME)/.config/opencode/cli.json
	@ln -sf $(ROOT_DIR)/opencode/package.json $(HOME)/.config/opencode/package.json
	@mkdir -p $(HOME)/.config/opencode/opencode-quota
	@for d in plugins $(QUOTA_ITEM); do \
			if [ -e "$(HOME)/.config/opencode/$$d" ] && [ ! -L "$(HOME)/.config/opencode/$$d" ]; then \
				echo "⚠ .config/opencode/$$d exists and is not a symlink — remove it manually and re-run"; \
			else \
				ln -sfn $(ROOT_DIR)/opencode/$$d $(HOME)/.config/opencode/$$d; \
			fi; \
		done
	@echo "✓ OpenCode configuration installed"

git:
	@echo "Installing git configuration..."
	@ln -sf $(ROOT_DIR)/.gitconfig $(HOME)/.gitconfig
	@ln -sf $(ROOT_DIR)/.gitignore_global $(HOME)/.gitignore_global
	@echo "✓ Git configuration installed"

tig:
	@echo "Installing tig configuration..."
	@ln -sf $(ROOT_DIR)/.tigrc $(HOME)/.tigrc
	@echo "✓ Tig configuration installed"

herdr:
	@echo "Installing herdr configuration..."
	@mkdir -p $(HOME)/.config/herdr
	@for f in $(HERDR_ITEMS); do \
			if [ -e "$(HOME)/.config/herdr/$$f" ] && [ ! -L "$(HOME)/.config/herdr/$$f" ]; then \
				echo "⚠ .config/herdr/$$f exists and is not a symlink — remove it manually and re-run"; \
			else \
				ln -sf $(ROOT_DIR)/herdr/$$f $(HOME)/.config/herdr/$$f; \
			fi; \
		done
	@echo "✓ Herdr configuration installed"

copilot:
	@echo "Installing Copilot CLI user-level configuration..."
	@mkdir -p $(HOME)/.copilot/hooks
	@for f in $(COPILOT_ITEMS); do \
			src=$${f%%:*}; dst=$${f##*:}; \
			if [ -e "$(HOME)/.copilot/$$dst" ] && [ ! -L "$(HOME)/.copilot/$$dst" ]; then \
				echo "⚠ .copilot/$$dst exists and is not a symlink — remove it manually and re-run"; \
			else \
				ln -sfn $(ROOT_DIR)/opencode/$$src $(HOME)/.copilot/$$dst; \
			fi; \
		done
	@mkdir -p $(HOME)/.copilot/skills
	@for d in $(COPILOT_SKILL_DIRS); do \
			if [ -e "$(HOME)/.copilot/skills/$$d" ] && [ ! -L "$(HOME)/.copilot/skills/$$d" ]; then \
				echo "⚠ .copilot/skills/$$d exists and is not a symlink — remove it manually and re-run"; \
			else \
				ln -sfn $(ROOT_DIR)/opencode/skills/$$d $(HOME)/.copilot/skills/$$d; \
			fi; \
		done
	@for c in $(COPILOT_COMMANDS); do \
			name=$${c%.md}; \
			mkdir -p $(HOME)/.copilot/skills/$$name; \
			if [ -e "$(HOME)/.copilot/skills/$$name/SKILL.md" ] && [ ! -L "$(HOME)/.copilot/skills/$$name/SKILL.md" ]; then \
				echo "⚠ .copilot/skills/$$name/SKILL.md exists and is not a symlink — remove it manually and re-run"; \
			else \
				ln -sfn $(ROOT_DIR)/opencode/commands/$$c $(HOME)/.copilot/skills/$$name/SKILL.md; \
			fi; \
		done
	@echo "✓ Copilot CLI configuration installed"

scripts:
	@echo "Installing utility scripts..."
	@mkdir -p $(HOME)/bin
	@ln -sf $(ROOT_DIR)/scripts/tig-mark-commit.sh $(HOME)/bin/tig-mark-commit
	@ln -sf $(ROOT_DIR)/scripts/tig-diff-selector.sh $(HOME)/bin/tig-diff-selector
	@echo "✓ Scripts installed to ~/bin"
	@echo "  Note: Ensure ~/bin is in your PATH"

uninstall:
	@echo "Removing dotfiles symlinks..."
	@for file in .aliases .zshrc .p10k.zsh .bashrc .bash_profile .bash_prompt .gitconfig .gitignore_global .tigrc; do \
			if [ -L "$(HOME)/$$file" ]; then \
				echo "  Removing $$file"; \
				rm "$(HOME)/$$file"; \
			fi; \
		done
	@echo "Removing OpenCode configuration symlinks..."
	@for f in $(OPENCODE_ITEMS) $(QUOTA_ITEM); do \
			if [ -L "$(HOME)/.config/opencode/$$f" ]; then \
				echo "  Removing .config/opencode/$$f"; \
				rm "$(HOME)/.config/opencode/$$f"; \
			fi; \
		done
	@echo "Removing neovim symlinks..."
	@if [ -L "$(HOME)/.config/nvim" ]; then \
			echo "  Removing .config/nvim"; \
			rm "$(HOME)/.config/nvim"; \
		fi
	@echo "Removing herdr symlinks..."
	@for f in $(HERDR_ITEMS); do \
			if [ -L "$(HOME)/.config/herdr/$$f" ]; then \
				echo "  Removing .config/herdr/$$f"; \
				rm "$(HOME)/.config/herdr/$$f"; \
			fi; \
		done
	@echo "Removing Copilot CLI configuration symlinks..."
	@for f in $(COPILOT_ITEMS); do \
			dst=$${f##*:}; \
			if [ -L "$(HOME)/.copilot/$$dst" ]; then \
				echo "  Removing .copilot/$$dst"; \
				rm "$(HOME)/.copilot/$$dst"; \
			fi; \
		done
	@for d in $(COPILOT_SKILL_DIRS); do \
			if [ -L "$(HOME)/.copilot/skills/$$d" ]; then \
				echo "  Removing .copilot/skills/$$d"; \
				rm "$(HOME)/.copilot/skills/$$d"; \
			fi; \
		done
	@for c in $(COPILOT_COMMANDS); do \
			name=$${c%.md}; \
			if [ -L "$(HOME)/.copilot/skills/$$name/SKILL.md" ]; then \
				echo "  Removing .copilot/skills/$$name/SKILL.md"; \
				rm "$(HOME)/.copilot/skills/$$name/SKILL.md"; \
				rmdir "$(HOME)/.copilot/skills/$$name" 2>/dev/null || true; \
			fi; \
		done
	@echo "Removing scripts..."
	@for script in tig-mark-commit tig-diff-selector; do \
			if [ -L "$(HOME)/bin/$$script" ]; then \
				echo "  Removing ~/bin/$$script"; \
				rm "$(HOME)/bin/$$script"; \
			fi; \
		done
	@echo "✓ Symlinks removed"

check:
	@echo "Checking dotfiles installation..."
	@echo ""
	@for file in .zshrc .p10k.zsh .aliases .bashrc .bash_profile .bash_prompt .gitconfig .gitignore_global .tigrc; do \
			if [ -L "$(HOME)/$$file" ]; then \
				target=$$(readlink "$(HOME)/$$file"); \
				if [ "$$target" = "$(ROOT_DIR)/$$file" ]; then \
					echo "✓ $$file -> $$target"; \
				else \
					echo "⚠ $$file -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/$$file" ]; then \
				echo "✗ $$file (exists but not a symlink)"; \
			else \
				echo "✗ $$file (not found)"; \
			fi; \
		done
	@echo ""
	@echo "Checking OpenCode configuration..."
	@for f in $(OPENCODE_ITEMS) $(QUOTA_ITEM); do \
			if [ -L "$(HOME)/.config/opencode/$$f" ]; then \
				target=$$(readlink "$(HOME)/.config/opencode/$$f"); \
				if [ "$$target" = "$(ROOT_DIR)/opencode/$$f" ]; then \
					echo "✓ .config/opencode/$$f -> $$target"; \
				else \
					echo "⚠ .config/opencode/$$f -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/.config/opencode/$$f" ]; then \
				echo "✗ .config/opencode/$$f (exists but not a symlink)"; \
			else \
				echo "✗ .config/opencode/$$f (not found)"; \
			fi; \
		done
	@echo ""
	@echo "Checking neovim installation..."
	@if [ -L "$(HOME)/.config/nvim" ]; then \
			target=$$(readlink "$(HOME)/.config/nvim"); \
			echo "✓ .config/nvim -> $$target"; \
			if [ -e "$$target/init.lua" ]; then \
				echo "✓ nvim/init.lua (found)"; \
			else \
				echo "✗ nvim/init.lua (not found)"; \
			fi; \
	elif [ -e "$(HOME)/.config/nvim" ]; then \
			echo "✗ .config/nvim (exists but not a symlink)"; \
	else \
			echo "✗ .config/nvim (not found)"; \
	fi
	@echo ""
	@echo "Checking herdr installation..."
	@for f in $(HERDR_ITEMS); do \
			if [ -L "$(HOME)/.config/herdr/$$f" ]; then \
				target=$$(readlink "$(HOME)/.config/herdr/$$f"); \
				if [ "$$target" = "$(ROOT_DIR)/herdr/$$f" ]; then \
					echo "✓ .config/herdr/$$f -> $$target"; \
				else \
					echo "⚠ .config/herdr/$$f -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/.config/herdr/$$f" ]; then \
				echo "✗ .config/herdr/$$f (exists but not a symlink)"; \
			else \
				echo "✗ .config/herdr/$$f (not found)"; \
			fi; \
		done
	@echo ""
	@echo "Checking Copilot CLI configuration..."
	@for f in $(COPILOT_ITEMS); do \
			src=$${f%%:*}; dst=$${f##*:}; \
			if [ -L "$(HOME)/.copilot/$$dst" ]; then \
				target=$$(readlink "$(HOME)/.copilot/$$dst"); \
				if [ "$$target" = "$(ROOT_DIR)/opencode/$$src" ]; then \
					echo "✓ .copilot/$$dst -> $$target"; \
				else \
					echo "⚠ .copilot/$$dst -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/.copilot/$$dst" ]; then \
				echo "✗ .copilot/$$dst (exists but not a symlink)"; \
			else \
				echo "✗ .copilot/$$dst (not found)"; \
			fi; \
		done
	@for d in $(COPILOT_SKILL_DIRS); do \
			if [ -L "$(HOME)/.copilot/skills/$$d" ]; then \
				target=$$(readlink "$(HOME)/.copilot/skills/$$d"); \
				if [ "$$target" = "$(ROOT_DIR)/opencode/skills/$$d" ]; then \
					echo "✓ .copilot/skills/$$d -> $$target"; \
				else \
					echo "⚠ .copilot/skills/$$d -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/.copilot/skills/$$d" ]; then \
				echo "✗ .copilot/skills/$$d (exists but not a symlink)"; \
			else \
				echo "✗ .copilot/skills/$$d (not found)"; \
			fi; \
		done
	@for c in $(COPILOT_COMMANDS); do \
			name=$${c%.md}; \
			if [ -L "$(HOME)/.copilot/skills/$$name/SKILL.md" ]; then \
				target=$$(readlink "$(HOME)/.copilot/skills/$$name/SKILL.md"); \
				if [ "$$target" = "$(ROOT_DIR)/opencode/commands/$$c" ]; then \
					echo "✓ .copilot/skills/$$name/SKILL.md -> $$target"; \
				else \
					echo "⚠ .copilot/skills/$$name/SKILL.md -> $$target (unexpected target)"; \
				fi; \
			elif [ -e "$(HOME)/.copilot/skills/$$name/SKILL.md" ]; then \
				echo "✗ .copilot/skills/$$name/SKILL.md (exists but not a symlink)"; \
			else \
				echo "✗ .copilot/skills/$$name/SKILL.md (not found)"; \
			fi; \
		done
	@echo ""
	@echo "Checking scripts installation..."
	@for script in tig-mark-commit tig-diff-selector; do \
			if [ -L "$(HOME)/bin/$$script" ]; then \
				target=$$(readlink "$(HOME)/bin/$$script"); \
				echo "✓ ~/bin/$$script -> $$target"; \
			elif [ -e "$(HOME)/bin/$$script" ]; then \
				echo "✗ ~/bin/$$script (exists but not a symlink)"; \
			else \
				echo "✗ ~/bin/$$script (not found)"; \
			fi; \
		done
