import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';
import clipboard from 'clipboardy';
import { findLatestTranscript, parseTranscript } from './transcript-parser.js';
import { buildSummary, formatDateForFilename } from './summary-builder.js';

export async function runExport({ projectPath, dryRun = false } = {}) {
  console.log(chalk.cyan('Scanning for latest transcript…'));

  const transcript = findLatestTranscript(projectPath);
  console.log(chalk.dim(`Found: ${transcript.path}`));

  console.log(chalk.cyan('Parsing transcript…'));
  const parsed = parseTranscript(transcript.path);

  const summary = buildSummary({
    parsed,
    transcriptPath: transcript.path,
    projectPath,
  });

  if (dryRun) {
    console.log(chalk.yellow('[dry-run] Skipping file save and clipboard copy.\n'));
  } else {
    // Save to ~/.claude/bridge/exports/
    const exportsDir = path.join(os.homedir(), '.claude', 'bridge', 'exports');
    fs.mkdirSync(exportsDir, { recursive: true });

    const filename = `${formatDateForFilename(new Date())}.md`;
    const outPath = path.join(exportsDir, filename);
    fs.writeFileSync(outPath, summary, { encoding: 'utf8' });
    console.log(chalk.green(`Saved: ${outPath}`));

    // Copy to clipboard
    try {
      await clipboard.write(summary);
      console.log(chalk.green('Copied to clipboard.'));
    } catch {
      console.warn(chalk.yellow('Could not copy to clipboard (headless environment?).'));
      console.log(chalk.dim('Summary saved to file — copy it manually from:'));
      console.log(chalk.dim(outPath));
    }
  }

  console.log('');
  console.log(chalk.bold('Summary:'));
  console.log(chalk.dim('─'.repeat(60)));
  const summaryLines = summary.split('\n');
  const previewLines = dryRun ? summaryLines : summaryLines.slice(0, 20);
  console.log(previewLines.join('\n'));
  if (!dryRun && summaryLines.length > 20) {
    console.log(chalk.dim(`… (${summaryLines.length - 20} more lines)`));
  }
  console.log(chalk.dim('─'.repeat(60)));

  if (!dryRun) {
    console.log('');
    console.log(chalk.bold('Next step:') + ' paste into Claude.ai Memory.');
  }
}
