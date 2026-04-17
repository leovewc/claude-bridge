#!/usr/bin/env node
import chalk from 'chalk';
import { runExport } from '../src/export.js';
import { runImport } from '../src/import.js';
import { runList } from '../src/list.js';

const args = process.argv.slice(2);
const command = args[0];

const HELP = `
${chalk.bold('claude-bridge')} — Sync memory between Claude Code and Claude.ai

${chalk.yellow('Usage:')}
  claude-bridge export [--project <path>] [--dry-run]
  claude-bridge import [<text>] [--show]
  claude-bridge list
  claude-bridge --help

${chalk.yellow('Commands:')}
  export       Parse latest transcript, save summary, copy to clipboard
  import       Write Claude.ai memory into ~/.claude/CLAUDE.md
  list         List all exports in ~/.claude/bridge/exports/

${chalk.yellow('Flags:')}
  --project    Specify project path for export (default: auto-detect latest)
  --dry-run    Print summary without saving file or copying to clipboard
  --show       Print current bridge block in CLAUDE.md (no import)

${chalk.yellow('Examples:')}
  claude-bridge export
  claude-bridge export --project D:/my/project
  claude-bridge export --dry-run
  claude-bridge import
  claude-bridge import "Remember: use ESM modules"
  claude-bridge import --show
  claude-bridge list
`;

if (!command || command === '--help' || command === '-h') {
  console.log(HELP);
  process.exit(0);
}

if (command === 'export') {
  const projectIdx = args.indexOf('--project');
  const projectPath = projectIdx !== -1 ? args[projectIdx + 1] : null;
  const dryRun = args.includes('--dry-run');
  runExport({ projectPath, dryRun }).catch((err) => {
    console.error(chalk.red('Export failed:'), err.message);
    process.exit(1);
  });
} else if (command === 'import') {
  const show = args.includes('--show');
  const text = (!show && args[1] && !args[1].startsWith('--')) ? args[1] : null;
  runImport({ text, show }).catch((err) => {
    console.error(chalk.red('Import failed:'), err.message);
    process.exit(1);
  });
} else if (command === 'list') {
  runList();
} else {
  console.error(chalk.red(`Unknown command: ${command}`));
  console.log(HELP);
  process.exit(1);
}
