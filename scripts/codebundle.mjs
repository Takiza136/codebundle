#!/usr/bin/env node
/**
 * codebundle CLI — Zero-dependency codebase context packer & token estimator for LLM prompts.
 * Requires Node.js >= 18.
 *
 * Usage:
 *   node scripts/codebundle.mjs [dir] [options]
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_IGNORED_DIRS,
  normalizePath,
  packContext,
  shouldIgnorePath,
} from '../lib/packer.mjs';

const DEFAULT_MAX_FILE_KB = 256;

function printHelp() {
  console.log(`
codebundle — Pack source files into a clean XML/Markdown context bundle for LLMs

Usage:
  node scripts/codebundle.mjs [directory] [options]

Options:
  --format <fmt>      Output format: xml (default) or markdown (alias: md)
  --compact           Trim trailing whitespace & collapse excessive blank lines
  --exclude-tests     Skip test directories and *.test.* / *.spec.* files
  --no-tree           Omit the ASCII directory tree header
  --prompt <text>     Wrap bundle with top-level prompt instructions
  --max-file-kb <kb>  Skip individual files larger than <kb> KB (default: ${DEFAULT_MAX_FILE_KB})
  --max-tokens <n>    Exit with code 1 if total estimated tokens exceed <n>
  --out <file>        Write output bundle to a file instead of stdout
  --json              Print structured JSON report (stats + per-file token breakdown)
  --stats             Print only summary & top heaviest files (no full bundle body)
  -h, --help          Show this help message

Examples:
  node scripts/codebundle.mjs . --compact --stats
  node scripts/codebundle.mjs src --format markdown --out context.md
  node scripts/codebundle.mjs . --exclude-tests --max-tokens 32000 --json
`.trim());
}

function parseArgs(argv) {
  const args = {
    dir: '.',
    format: 'xml',
    compact: false,
    excludeTests: false,
    includeTree: true,
    maxFileKb: DEFAULT_MAX_FILE_KB,
    maxTokens: null,
    prompt: '',
    out: null,
    json: false,
    statsOnly: false,
    help: false,
  };

  let dirSet = false;

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      args.help = true;
    } else if (token === '--compact' || token === '--slim') {
      args.compact = true;
    } else if (token === '--exclude-tests') {
      args.excludeTests = true;
    } else if (token === '--no-tree') {
      args.includeTree = false;
    } else if (token === '--json') {
      args.json = true;
    } else if (token === '--stats') {
      args.statsOnly = true;
    } else if (token === '--format') {
      const next = (argv[++i] || '').toLowerCase();
      if (next === 'md' || next === 'markdown') {
        args.format = 'markdown';
      } else if (next === 'xml') {
        args.format = 'xml';
      } else {
        console.error('Error: --format must be "xml" or "markdown" (or "md").');
        process.exit(2);
      }
    } else if (token === '--max-file-kb') {
      const next = Number(argv[++i]);
      if (!Number.isFinite(next) || next <= 0) {
        console.error('Error: --max-file-kb must be a positive number.');
        process.exit(2);
      }
      args.maxFileKb = next;
    } else if (token === '--max-tokens') {
      const next = Number(argv[++i]);
      if (!Number.isFinite(next) || next <= 0) {
        console.error('Error: --max-tokens must be a positive number.');
        process.exit(2);
      }
      args.maxTokens = Math.floor(next);
    } else if (token === '--prompt') {
      const next = argv[++i];
      if (next === undefined) {
        console.error('Error: --prompt requires instruction text.');
        process.exit(2);
      }
      args.prompt = next;
    } else if (token === '--out') {
      const next = argv[++i];
      if (!next) {
        console.error('Error: --out requires a file path.');
        process.exit(2);
      }
      args.out = next;
    } else if (!token.startsWith('-') && !dirSet) {
      args.dir = token;
      dirSet = true;
    } else {
      console.error(`Error: Unknown option "${token}". Run with --help for usage.`);
      process.exit(2);
    }
  }

  return args;
}

/**
 * Load simple top-level ignore patterns from .gitignore if present.
 */
function loadGitignoreNames(rootDir) {
  const names = new Set();
  const gitignorePath = path.join(rootDir, '.gitignore');
  if (!fs.existsSync(gitignorePath)) return names;

  try {
    const raw = fs.readFileSync(gitignorePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) continue;
      const cleaned = trimmed.replace(/^\/+/, '').replace(/\/+$/, '');
      if (cleaned && !cleaned.includes('*') && !cleaned.includes('/')) {
        names.add(cleaned);
      }
    }
  } catch {
    // Ignore unreadable .gitignore
  }
  return names;
}

/**
 * Recursively collect UTF-8 source files from rootDir, skipping ignored/oversized entries.
 */
function collectFiles(rootDir, options) {
  const { excludeTests, maxFileBytes, outResolved } = options;
  const gitignoreNames = loadGitignoreNames(rootDir);
  const files = [];
  const skippedOversized = [];

  function walk(currentDir) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relPath = normalizePath(path.relative(rootDir, fullPath));
      if (!relPath) continue;

      if (entry.isSymbolicLink()) continue;

      if (entry.isDirectory()) {
        if (DEFAULT_IGNORED_DIRS.has(entry.name) || gitignoreNames.has(entry.name)) {
          continue;
        }
        if (
          excludeTests &&
          ['test', 'tests', '__tests__', 'spec', 'specs'].includes(entry.name.toLowerCase())
        ) {
          continue;
        }
        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      if (outResolved && path.resolve(fullPath) === outResolved) continue;
      if (gitignoreNames.has(entry.name)) continue;
      if (shouldIgnorePath(relPath, { excludeTests })) continue;

      let stat;
      try {
        stat = fs.statSync(fullPath);
      } catch {
        continue;
      }

      if (stat.size > maxFileBytes) {
        skippedOversized.push({ path: relPath, reason: 'exceeds-max-file-kb', bytes: stat.size });
        continue;
      }

      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        files.push({ path: relPath, content });
      } catch {
        // Skip unreadable files
      }
    }
  }

  walk(rootDir);
  return { files, skippedOversized };
}

function formatStatsReport(result, targetLabel, maxTokens) {
  const divider = '─'.repeat(60);
  const lines = [
    '',
    `codebundle · Context Summary`,
    divider,
    `Target       : ${targetLabel}`,
    `Format       : ${result.format}${result.slim ? ' (compact)' : ''}`,
    `Files packed : ${result.stats.fileCount} (skipped: ${result.stats.skippedCount})`,
    `Total lines  : ${result.stats.totalLines.toLocaleString('en-US')}`,
    `Est. tokens  : ~${result.stats.totalTokens.toLocaleString('en-US')}${
      result.stats.savedTokens > 0
        ? ` (saved ~${result.stats.savedTokens.toLocaleString('en-US')} via compact)`
        : ''
    }`,
  ];

  if (maxTokens !== null) {
    const pct = Math.round((result.stats.totalTokens / maxTokens) * 100);
    const over = result.stats.totalTokens > maxTokens;
    lines.push(
      `Token budget : ${result.stats.totalTokens.toLocaleString('en-US')} / ${maxTokens.toLocaleString('en-US')} (${pct}%) ${over ? '[EXCEEDED]' : '[OK]'}`
    );
  }

  lines.push(divider);

  const heaviest = [...result.files].sort((a, b) => b.tokens - a.tokens).slice(0, 8);
  if (heaviest.length > 0) {
    lines.push('Top files by estimated tokens:');
    heaviest.forEach((f, idx) => {
      const tok = String(f.tokens).padStart(6);
      lines.push(`  ${idx + 1}. ${tok} tok · ${f.path} (${f.lines} lines)`);
    });
  } else {
    lines.push('No source files matched.');
  }

  lines.push('');
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const rootDir = path.resolve(process.cwd(), args.dir);
  if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
    console.error(`Error: Directory not found: ${args.dir}`);
    process.exit(2);
  }

  const outResolved = args.out ? path.resolve(process.cwd(), args.out) : null;
  const projectName = path.basename(rootDir) || 'project';

  const { files, skippedOversized } = collectFiles(rootDir, {
    excludeTests: args.excludeTests,
    maxFileBytes: Math.round(args.maxFileKb * 1024),
    outResolved,
  });

  const result = packContext(files, {
    format: args.format,
    slim: args.compact,
    includeTree: args.includeTree,
    respectDefaultIgnores: true,
    excludeTests: args.excludeTests,
    projectName,
    instruction: args.prompt,
  });

  if (skippedOversized.length > 0) {
    result.skipped.push(...skippedOversized);
    result.stats.skippedCount = result.skipped.length;
  }

  if (outResolved) {
    fs.mkdirSync(path.dirname(outResolved), { recursive: true });
    fs.writeFileSync(outResolved, result.output, 'utf8');
  }

  if (args.json) {
    const payload = {
      target: args.dir,
      projectName: result.projectName,
      format: result.format,
      compact: result.slim,
      out: args.out,
      budget:
        args.maxTokens !== null
          ? {
              maxTokens: args.maxTokens,
              withinBudget: result.stats.totalTokens <= args.maxTokens,
            }
          : null,
      stats: result.stats,
      files: result.files.map(({ path: filePath, lines, chars, tokens, savedTokens }) => ({
        path: filePath,
        lines,
        chars,
        tokens,
        savedTokens,
      })),
      skipped: result.skipped,
    };
    console.log(JSON.stringify(payload, null, 2));
  } else if (args.statsOnly || outResolved) {
    console.log(formatStatsReport(result, args.dir, args.maxTokens));
    if (outResolved) {
      console.log(`Saved bundle to: ${args.out}`);
    }
  } else {
    process.stdout.write(result.output);
  }

  if (args.maxTokens !== null && result.stats.totalTokens > args.maxTokens) {
    process.exit(1);
  }
}

main();
