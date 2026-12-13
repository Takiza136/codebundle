import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDirectoryTree,
  estimateTokens,
  isLikelyBinaryContent,
  normalizePath,
  packContext,
  shouldIgnorePath,
  slimContent,
} from '../lib/packer.mjs';

test('normalizePath converts Windows separators and strips leading prefixes', () => {
  assert.equal(normalizePath('.\\src\\app\\page.tsx'), 'src/app/page.tsx');
  assert.equal(normalizePath('/lib/packer.mjs'), 'lib/packer.mjs');
});

test('shouldIgnorePath filters node_modules, lockfiles, binaries, and optional tests', () => {
  assert.equal(shouldIgnorePath('node_modules/react/index.js'), true);
  assert.equal(shouldIgnorePath('package-lock.json'), true);
  assert.equal(shouldIgnorePath('public/avatar.png'), true);
  assert.equal(shouldIgnorePath('dist/bundle.min.js'), true);
  assert.equal(shouldIgnorePath('src/index.ts'), false);
  assert.equal(shouldIgnorePath('tests/app.test.ts', { excludeTests: false }), false);
  assert.equal(shouldIgnorePath('tests/app.test.ts', { excludeTests: true }), true);
});

test('isLikelyBinaryContent detects NUL bytes and accepts normal UTF-8 code', () => {
  assert.equal(isLikelyBinaryContent('const x = 42;\nconsole.log(x);'), false);
  assert.equal(isLikelyBinaryContent('PNG\x00\x01\x02\x03'), true);
});

test('slimContent trims trailing spaces and collapses excessive blank lines', () => {
  const input = 'const a = 1;   \r\n\r\n\r\n\r\nconst b = 2;\t\n';
  assert.equal(slimContent(input), 'const a = 1;\n\nconst b = 2;');
});

test('buildDirectoryTree outputs sorted directories before files', () => {
  const tree = buildDirectoryTree(['README.md', 'src/index.ts', 'src/utils/math.ts']);
  assert.equal(
    tree,
    [
      '├── src/',
      '│   ├── utils/',
      '│   │   └── math.ts',
      '│   └── index.ts',
      '└── README.md',
    ].join('\n')
  );
});

test('packContext generates XML bundle with tree, token stats, and skipped files', () => {
  const result = packContext(
    [
      { path: 'node_modules/pkg/index.js', content: 'ignored' },
      { path: 'src/app.ts', content: 'export const greet = (name: string) => `Hi ${name}`;   \n\n\n\n' },
      { path: 'README.md', content: '# Demo\nHello world' },
    ],
    { format: 'xml', slim: true, projectName: 'demo' }
  );

  assert.equal(result.stats.fileCount, 2);
  assert.equal(result.stats.skippedCount, 1);
  assert.ok(result.stats.totalTokens > 0);
  assert.match(result.output, /<context project="demo" files="2">/);
  assert.match(result.output, /<directory_tree>/);
  assert.match(result.output, /<file path="src\/app\.ts"/);
  assert.doesNotMatch(result.output, /node_modules/);
});

test('packContext generates Markdown bundle and escapes nested code fences', () => {
  const result = packContext(
    [
      { path: 'docs/guide.md', content: 'Example:\n```js\nconsole.log(1)\n```' },
    ],
    { format: 'markdown', projectName: 'docs-app' }
  );

  assert.match(result.output, /# Context Bundle: docs-app/);
  assert.match(result.output, /````markdown/);
  assert.ok(estimateTokens(result.output) > 10);
});

test('packContext prepends prompt instructions in XML and Markdown formats', () => {
  const files = [{ path: 'src/app.ts', content: 'export const ok = true;' }];
  const xml = packContext(files, {
    format: 'xml',
    instruction: 'Review this module for bugs.',
  });
  assert.match(xml.output, /<instructions>\nReview this module for bugs\.\n<\/instructions>/);

  const md = packContext(files, {
    format: 'markdown',
    instruction: 'Explain the architecture.',
  });
  assert.match(md.output, /## Prompt Instructions\n\nExplain the architecture\./);
});
