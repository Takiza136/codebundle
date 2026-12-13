/**
 * codebundle Core Packer Engine (Zero-Dependency ES Module)
 * Shared between the Node.js CLI and the browser Web Playground.
 */

export const DEFAULT_IGNORED_DIRS = new Set([
  '.git',
  '.hg',
  '.svn',
  'node_modules',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.vercel',
  '.turbo',
  '.cache',
  'dist',
  'build',
  'out',
  'coverage',
  '__pycache__',
  '.venv',
  'venv',
  'vendor',
  'target',
  '.idea',
  '.vscode',
]);

export const DEFAULT_IGNORED_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'bun.lock',
  'composer.lock',
  'cargo.lock',
  'poetry.lock',
  '.ds_store',
  'thumbs.db',
]);

export const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.bmp',
  '.svgz',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.7z',
  '.rar',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.eot',
  '.mp3',
  '.mp4',
  '.wav',
  '.mov',
  '.avi',
  '.webm',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.bin',
  '.sqlite',
  '.db',
  '.pyc',
  '.class',
  '.jar',
]);

const EXT_TO_LANG = {
  '.ts': 'ts',
  '.tsx': 'tsx',
  '.js': 'js',
  '.jsx': 'jsx',
  '.mjs': 'js',
  '.cjs': 'js',
  '.json': 'json',
  '.md': 'markdown',
  '.css': 'css',
  '.scss': 'scss',
  '.html': 'html',
  '.xml': 'xml',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.py': 'python',
  '.php': 'php',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.kt': 'kotlin',
  '.sql': 'sql',
  '.sh': 'bash',
  '.ps1': 'powershell',
  '.toml': 'toml',
  '.txt': 'text',
};

/**
 * Normalize relative file path to POSIX forward slashes without leading "./" or "/".
 */
export function normalizePath(filePath) {
  return String(filePath || '')
    .replace(/\\/g, '/')
    .replace(/^\.\/+/, '')
    .replace(/^\/+/, '');
}

/**
 * Extract lowercase extension including leading dot, or empty string.
 */
export function getExtension(filePath) {
  const clean = normalizePath(filePath);
  const base = clean.split('/').pop() || '';
  const idx = base.lastIndexOf('.');
  if (idx <= 0) return '';
  return base.slice(idx).toLowerCase();
}

/**
 * Check whether a file path should be skipped by default ignore rules.
 */
export function shouldIgnorePath(filePath, options = {}) {
  const { excludeTests = false, ignoreMinified = true } = options;
  const clean = normalizePath(filePath);
  if (!clean) return true;

  const segments = clean.split('/');
  const filename = (segments[segments.length - 1] || '').toLowerCase();

  for (let i = 0; i < segments.length - 1; i++) {
    if (DEFAULT_IGNORED_DIRS.has(segments[i])) return true;
  }

  if (DEFAULT_IGNORED_FILES.has(filename)) return true;

  const ext = getExtension(filename);
  if (BINARY_EXTENSIONS.has(ext)) return true;

  if (ignoreMinified && (filename.endsWith('.min.js') || filename.endsWith('.min.css'))) {
    return true;
  }

  if (excludeTests) {
    const lowerPath = clean.toLowerCase();
    if (
      segments.some((s) => ['test', 'tests', '__tests__', 'spec', 'specs'].includes(s.toLowerCase())) ||
      /\.(test|spec)\.[a-z0-9]+$/i.test(lowerPath)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Heuristic check to detect binary content via NUL bytes or excessive non-printable bytes.
 */
export function isLikelyBinaryContent(content) {
  if (typeof content !== 'string' || content.length === 0) return false;
  const sample = content.slice(0, 2048);
  let nonPrintable = 0;
  for (let i = 0; i < sample.length; i++) {
    const code = sample.charCodeAt(i);
    if (code === 0) return true;
    if (code < 9 || (code > 13 && code < 32)) {
      nonPrintable++;
    }
  }
  return nonPrintable / sample.length > 0.1;
}

/**
 * Estimate LLM tokens (BPE-calibrated heuristic for mixed code & prose).
 * Roughly ~3.6 chars/token for code-dense text, weighted with word/symbol splits.
 */
export function estimateTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const charEstimate = trimmed.length / 3.7;
  const tokenLikeUnits = trimmed.split(/[\s(){}[\].,;:=<>+\-*/"'`]+/).filter(Boolean).length;
  return Math.max(1, Math.round((charEstimate + tokenLikeUnits * 1.15) / 2));
}

/**
 * Optionally slim file content by normalizing line endings, removing trailing whitespace,
 * and collapsing 3+ consecutive blank lines into a single blank line.
 */
export function slimContent(content, options = {}) {
  const { trimWhitespace = true, collapseBlankLines = true } = options;
  let out = String(content || '').replace(/\r\n/g, '\n');

  if (trimWhitespace) {
    out = out
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n')
      .trim();
  }

  if (collapseBlankLines) {
    out = out.replace(/\n{3,}/g, '\n\n');
  }

  return out;
}

/**
 * Build a clean ASCII directory tree from a list of normalized relative paths.
 */
export function buildDirectoryTree(paths) {
  const root = new Map();

  for (const rawPath of paths) {
    const clean = normalizePath(rawPath);
    if (!clean) continue;
    const parts = clean.split('/');
    let cursor = root;
    for (const part of parts) {
      if (!cursor.has(part)) cursor.set(part, new Map());
      cursor = cursor.get(part);
    }
  }

  const lines = [];
  function walk(node, prefix) {
    const entries = Array.from(node.entries()).sort(([aName, aMap], [bName, bMap]) => {
      const aIsDir = aMap.size > 0;
      const bIsDir = bMap.size > 0;
      if (aIsDir !== bIsDir) return aIsDir ? -1 : 1;
      return aName.localeCompare(bName);
    });

    entries.forEach(([name, children], idx) => {
      const isLast = idx === entries.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const isDir = children.size > 0;
      lines.push(`${prefix}${connector}${name}${isDir ? '/' : ''}`);
      if (isDir) {
        walk(children, `${prefix}${isLast ? '    ' : '│   '}`);
      }
    });
  }

  walk(root, '');
  return lines.join('\n');
}

function escapeXmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getFenceForContent(content) {
  const matches = content.match(/`{3,}/g);
  if (!matches) return '```';
  const maxLen = Math.max(...matches.map((m) => m.length));
  return '`'.repeat(maxLen + 1);
}

/**
 * Pack an array of `{ path, content }` files into a structured XML or Markdown LLM bundle.
 *
 * @param {Array<{ path: string, content: string }>} inputFiles
 * @param {{
 *   format?: 'xml' | 'markdown',
 *   slim?: boolean,
 *   includeTree?: boolean,
 *   respectDefaultIgnores?: boolean,
 *   excludeTests?: boolean,
 *   projectName?: string,
 *   instruction?: string
 * }} [options]
 */
export function packContext(inputFiles, options = {}) {
  const {
    format = 'xml',
    slim = false,
    includeTree = true,
    respectDefaultIgnores = true,
    excludeTests = false,
    projectName = 'project',
    instruction = '',
  } = options;

  const packedFiles = [];
  const skippedFiles = [];

  for (const raw of inputFiles || []) {
    const cleanPath = normalizePath(raw?.path);
    if (!cleanPath) continue;

    if (respectDefaultIgnores && shouldIgnorePath(cleanPath, { excludeTests })) {
      skippedFiles.push({ path: cleanPath, reason: 'ignored-pattern' });
      continue;
    }

    const rawContent = typeof raw?.content === 'string' ? raw.content : '';
    if (isLikelyBinaryContent(rawContent)) {
      skippedFiles.push({ path: cleanPath, reason: 'binary-content' });
      continue;
    }

    const originalTokens = estimateTokens(rawContent);
    const processedContent = slim ? slimContent(rawContent) : rawContent.replace(/\r\n/g, '\n');
    const tokens = estimateTokens(processedContent);
    const lines = processedContent ? processedContent.split('\n').length : 0;

    packedFiles.push({
      path: cleanPath,
      content: processedContent,
      chars: processedContent.length,
      lines,
      tokens,
      originalTokens,
      savedTokens: Math.max(0, originalTokens - tokens),
    });
  }

  packedFiles.sort((a, b) => a.path.localeCompare(b.path));

  const tree = buildDirectoryTree(packedFiles.map((f) => f.path));
  const cleanInstruction = typeof instruction === 'string' ? instruction.trim() : '';
  let output = '';

  if (format === 'markdown') {
    const sections = [`# Context Bundle: ${projectName}`, ''];
    if (cleanInstruction) {
      sections.push('## Prompt Instructions', '', cleanInstruction, '');
    }
    if (includeTree && tree) {
      sections.push('## Project Structure', '', '```text', tree, '```', '');
    }
    sections.push('## Files', '');
    for (const file of packedFiles) {
      const lang = EXT_TO_LANG[getExtension(file.path)] || '';
      const fence = getFenceForContent(file.content);
      sections.push(`### \`${file.path}\``, '', `${fence}${lang}`, file.content, fence, '');
    }
    output = sections.join('\n').trim() + '\n';
  } else {
    const lines = [`<context project="${escapeXmlAttr(projectName)}" files="${packedFiles.length}">`];
    if (cleanInstruction) {
      lines.push('<instructions>', cleanInstruction, '</instructions>');
    }
    if (includeTree && tree) {
      lines.push('<directory_tree>', tree, '</directory_tree>');
    }
    lines.push('<files>');
    for (const file of packedFiles) {
      lines.push(
        `<file path="${escapeXmlAttr(file.path)}" lines="${file.lines}" tokens="${file.tokens}">`,
        file.content,
        '</file>'
      );
    }
    lines.push('</files>', '</context>', '');
    output = lines.join('\n');
  }

  const totalTokens = estimateTokens(output);
  const totalContentTokens = packedFiles.reduce((sum, f) => sum + f.tokens, 0);
  const savedTokens = packedFiles.reduce((sum, f) => sum + f.savedTokens, 0);
  const totalLines = packedFiles.reduce((sum, f) => sum + f.lines, 0);
  const totalChars = output.length;

  return {
    format,
    slim,
    projectName,
    tree,
    output,
    files: packedFiles,
    skipped: skippedFiles,
    stats: {
      fileCount: packedFiles.length,
      skippedCount: skippedFiles.length,
      totalLines,
      totalChars,
      totalContentTokens,
      totalTokens,
      savedTokens,
    },
  };
}
