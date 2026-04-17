import fs from 'fs';
import path from 'path';
import os from 'os';

export function findLatestTranscript(projectPath) {
  const projectsDir = path.join(os.homedir(), '.claude', 'projects');

  if (!fs.existsSync(projectsDir)) {
    throw new Error(`Claude projects directory not found: ${projectsDir}`);
  }

  let candidates = [];

  if (projectPath) {
    // Convert absolute path to the directory name Claude Code uses
    const dirName = projectPath.replace(/[/\\]/g, '-').replace(/^-/, '');
    const targetDir = path.join(projectsDir, dirName);
    if (!fs.existsSync(targetDir)) {
      throw new Error(`Project directory not found: ${targetDir}`);
    }
    candidates = collectJsonlFiles(targetDir);
  } else {
    // Scan all project subdirectories
    const entries = fs.readdirSync(projectsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        candidates.push(...collectJsonlFiles(path.join(projectsDir, entry.name)));
      }
    }
  }

  if (candidates.length === 0) {
    throw new Error('No transcript files (.jsonl) found in ~/.claude/projects/');
  }

  // Sort by modification time descending, return newest
  candidates.sort((a, b) => b.mtime - a.mtime);
  return candidates[0];
}

function collectJsonlFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.jsonl')) {
      const fullPath = path.join(dir, entry.name);
      const stat = fs.statSync(fullPath);
      results.push({ path: fullPath, mtime: stat.mtimeMs, dir });
    }
  }
  return results;
}

export function parseTranscript(filePath) {
  const lines = fs.readFileSync(filePath, 'utf8').split('\n').filter(Boolean);

  const filesModified = new Map(); // path -> 'Write' | 'Edit'
  const filesRead = new Set();
  const commands = [];
  const userMessages = [];
  const assistantMessages = [];
  const keyNotes = [];

  const KEY_DECISION_PATTERNS = [
    /\b(decided?|because|注意|重要|关键|therefore|reason|due to|in order to)\b/i,
  ];

  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }

    const { type, message } = entry;
    if (!message) continue;

    if (message.role === 'user') {
      const text = extractText(message.content);
      if (text) userMessages.push(text);
    }

    if (message.role === 'assistant') {
      const blocks = Array.isArray(message.content) ? message.content : [];

      for (const block of blocks) {
        if (block.type === 'text' && block.text) {
          assistantMessages.push(block.text);
          for (const pattern of KEY_DECISION_PATTERNS) {
            if (pattern.test(block.text)) {
              // Extract the relevant sentence(s)
              const sentences = block.text
                .split(/(?<=[.。！!？?])\s+/)
                .filter((s) => pattern.test(s) && s.length < 300);
              keyNotes.push(...sentences);
            }
          }
        }

        if (block.type === 'tool_use') {
          const { name, input } = block;
          if ((name === 'Write' || name === 'Edit') && input?.file_path) {
            filesModified.set(input.file_path, name);
          }
          if (name === 'Read' && input?.file_path) {
            filesRead.add(input.file_path);
          }
          if (name === 'Bash' && input?.command) {
            const cmd = input.command.trim();
            if (cmd && !commands.includes(cmd)) {
              commands.push(cmd);
            }
          }
        }
      }
    }
  }

  return {
    userMessages,
    assistantMessages,
    filesModified: [...filesModified.entries()].map(([p, op]) => ({ path: p, op })),
    filesRead: [...filesRead],
    commands,
    keyNotes: [...new Set(keyNotes)].slice(0, 10),
  };
}

function extractText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join(' ')
      .trim();
  }
  return '';
}
