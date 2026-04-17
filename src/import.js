import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';
import clipboard from 'clipboardy';

const MARKER_START = '<!-- claude-bridge:start -->';
const MARKER_END = '<!-- claude-bridge:end -->';

export async function runImport({ text, show = false } = {}) {
  const claudeDir = path.join(os.homedir(), '.claude');
  const claudeMdPath = path.join(claudeDir, 'CLAUDE.md');

  // --show: print current bridge block content and exit
  if (show) {
    if (!fs.existsSync(claudeMdPath)) {
      console.log(chalk.yellow('CLAUDE.md does not exist yet.'));
      return;
    }
    const existing = fs.readFileSync(claudeMdPath, { encoding: 'utf8' });
    const startIdx = existing.indexOf(MARKER_START);
    const endIdx = existing.indexOf(MARKER_END);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      console.log(chalk.yellow('No claude-bridge block found in CLAUDE.md.'));
      return;
    }
    const blockContent = existing.slice(startIdx + MARKER_START.length, endIdx).trim();
    console.log(chalk.bold('Current claude-bridge block:'));
    console.log(chalk.dim('─'.repeat(60)));
    console.log(blockContent);
    console.log(chalk.dim('─'.repeat(60)));
    return;
  }

  let content = text;

  if (!content) {
    console.log(chalk.cyan('Reading from clipboard…'));
    try {
      content = await clipboard.read();
    } catch {
      throw new Error('Could not read clipboard. Pass text as an argument: claude-bridge import "<text>"');
    }
  }

  if (!content || !content.trim()) {
    throw new Error('No content to import (clipboard is empty or argument is blank).');
  }

  fs.mkdirSync(claudeDir, { recursive: true });

  let existing = '';
  if (fs.existsSync(claudeMdPath)) {
    existing = fs.readFileSync(claudeMdPath, { encoding: 'utf8' });
  }

  const block = `${MARKER_START}\n${content.trim()}\n${MARKER_END}`;

  let updated;
  const startIdx = existing.indexOf(MARKER_START);
  const endIdx = existing.indexOf(MARKER_END);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    updated = existing.slice(0, startIdx) + block + existing.slice(endIdx + MARKER_END.length);
    console.log(chalk.green('Updated existing claude-bridge block in CLAUDE.md.'));
  } else {
    const separator = existing.endsWith('\n') || existing === '' ? '\n' : '\n\n';
    updated = existing + separator + block + '\n';
    console.log(chalk.green('Appended claude-bridge block to CLAUDE.md.'));
  }

  fs.writeFileSync(claudeMdPath, updated, { encoding: 'utf8' });
  console.log(chalk.dim(`Written to: ${claudeMdPath}`));

  const lineCount = content.trim().split('\n').length;
  console.log(chalk.dim(`Content: ${lineCount} line(s), ${content.length} chars`));
}
