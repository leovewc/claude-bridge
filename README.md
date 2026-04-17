# claude-bridge

Sync memory between Claude Code and Claude.ai — no API key required.

## Install

```bash
npm install -g claude-bridge
```

Or install locally from source:

```bash
git clone <repo>
cd claude-bridge
npm install
npm install -g .
```

## Commands

### `claude-bridge export`

Reads the latest Claude Code session transcript, extracts what was done (files modified, commands run, key decisions), generates a Markdown summary, saves it to `~/.claude/bridge/exports/`, and copies it to your clipboard.

```bash
# Auto-detect latest transcript
claude-bridge export

# Target a specific project
claude-bridge export --project D:/my/project

# Preview only — no file saved, clipboard unchanged
claude-bridge export --dry-run
```

### `claude-bridge import`

Writes a block of text (from clipboard or argument) into `~/.claude/CLAUDE.md`, wrapped in HTML comment markers. Running it again replaces the block — never duplicates.

```bash
# Read from clipboard
claude-bridge import

# Pass text directly
claude-bridge import "Remember: always use ESM modules in this project"

# View what's currently stored
claude-bridge import --show
```

### `claude-bridge list`

Lists all exported summaries in `~/.claude/bridge/exports/`, newest first.

```bash
claude-bridge list
```

## Workflow

```
Claude Code session
       │
       ▼
claude-bridge export
  └─ parses ~/.claude/projects/**/*.jsonl
  └─ saves  ~/.claude/bridge/exports/YYYY-MM-DD-HH-MM.md
  └─ copies summary to clipboard
       │
       ▼
Paste into Claude.ai Memory
       │  (use Claude.ai normally, build up memory over time)
       ▼
Copy memory text from Claude.ai
       │
       ▼
claude-bridge import
  └─ writes into ~/.claude/CLAUDE.md
  └─ wrapped in <!-- claude-bridge:start/end --> markers
       │
       ▼
Claude Code reads CLAUDE.md on next session
```

## Cross-platform notes

- **Windows**: Paths use `os.homedir()` and `path.join()` — no hardcoded separators. If `cat` shows garbled Chinese, open the file in VS Code or run `chcp 65001` in your terminal first.
- **macOS / Linux**: Works out of the box.
- **Clipboard**: Uses [clipboardy](https://github.com/sindresorhus/clipboardy). In headless/SSH environments clipboard copy will gracefully fail and print the file path instead.

## How transcripts are parsed

No API calls are made. The parser reads `.jsonl` files line by line and extracts:

- `tool_use` blocks with `Write`/`Edit` → files modified
- `tool_use` blocks with `Bash` → commands run
- First `user` message → session goal
- First `assistant` text → summary of what was done
- `assistant` sentences containing decision keywords → key notes

## License

MIT
