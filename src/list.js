import fs from 'fs';
import path from 'path';
import os from 'os';
import chalk from 'chalk';

export function runList() {
  const exportsDir = path.join(os.homedir(), '.claude', 'bridge', 'exports');

  if (!fs.existsSync(exportsDir)) {
    console.log(chalk.yellow('No exports found. Run `claude-bridge export` first.'));
    return;
  }

  const entries = fs.readdirSync(exportsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => {
      const fullPath = path.join(exportsDir, e.name);
      const stat = fs.statSync(fullPath);
      return { name: e.name, size: stat.size, mtime: stat.mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime);

  if (entries.length === 0) {
    console.log(chalk.yellow('No export files found in ' + exportsDir));
    return;
  }

  console.log(chalk.bold(`Exports in ${exportsDir}\n`));
  for (const entry of entries) {
    const sizeStr = formatSize(entry.size);
    console.log(`  ${chalk.cyan(entry.name)}  ${chalk.dim(sizeStr)}`);
  }
  console.log(chalk.dim(`\n${entries.length} file(s)`));
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
