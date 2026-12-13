import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLI_PATH = path.resolve(__dirname, '../scripts/codebundle.mjs');

function createFixtureDir() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codebundle-cli-'));
  fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'node_modules', 'fake-pkg'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'tests'), { recursive: true });

  fs.writeFileSync(
    path.join(tmpDir, 'src', 'index.js'),
    'export function add(a, b) {   \n\n\n\n  return a + b;\n}\n',
    'utf8'
  );
  fs.writeFileSync(path.join(tmpDir, 'tests', 'index.test.js'), 'console.log("test");\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, 'node_modules', 'fake-pkg', 'index.js'), 'ignored\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, 'package-lock.json'), '{"lockfileVersion": 3}\n', 'utf8');
  fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Fixture\nSample repo.\n', 'utf8');
  return tmpDir;
}

test('CLI outputs XML bundle to stdout and skips ignored directories/lockfiles', () => {
  const fixture = createFixtureDir();
  try {
    const stdout = execFileSync(process.execPath, [CLI_PATH, fixture, '--compact'], {
      encoding: 'utf8',
    });
    assert.match(stdout, /<context project="/);
    assert.match(stdout, /<file path="src\/index\.js"/);
    assert.match(stdout, /<file path="README\.md"/);
    assert.doesNotMatch(stdout, /node_modules/);
    assert.doesNotMatch(stdout, /package-lock\.json/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('CLI --json and --exclude-tests return structured stats without test files', () => {
  const fixture = createFixtureDir();
  try {
    const stdout = execFileSync(
      process.execPath,
      [CLI_PATH, fixture, '--exclude-tests', '--compact', '--json'],
      { encoding: 'utf8' }
    );
    const data = JSON.parse(stdout);
    assert.equal(data.compact, true);
    assert.equal(data.stats.fileCount, 2);
    assert.ok(data.files.every((f) => !f.path.includes('tests/')));
    assert.ok(data.stats.totalTokens > 0);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('CLI --format markdown --out writes bundle file and avoids self-inclusion', () => {
  const fixture = createFixtureDir();
  const outFile = path.join(fixture, 'bundle.md');
  try {
    const stdout = execFileSync(
      process.execPath,
      [CLI_PATH, fixture, '--format', 'markdown', '--out', outFile],
      { encoding: 'utf8' }
    );
    assert.match(stdout, /Saved bundle to:/);
    assert.equal(fs.existsSync(outFile), true);
    const content = fs.readFileSync(outFile, 'utf8');
    assert.match(content, /# Context Bundle:/);
    assert.match(content, /### `src\/index\.js`/);
    assert.doesNotMatch(content, /bundle\.md/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('CLI --max-tokens exits with code 1 when token budget is exceeded', () => {
  const fixture = createFixtureDir();
  try {
    const res = spawnSync(
      process.execPath,
      [CLI_PATH, fixture, '--max-tokens', '5', '--stats'],
      { encoding: 'utf8' }
    );
    assert.equal(res.status, 1);
    assert.match(res.stdout, /\[EXCEEDED\]/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});

test('CLI --prompt injects instructions at the top of the output bundle', () => {
  const fixture = createFixtureDir();
  try {
    const stdout = execFileSync(
      process.execPath,
      [CLI_PATH, fixture, '--compact', '--prompt', 'Audit this code for edge cases.'],
      { encoding: 'utf8' }
    );
    assert.match(stdout, /<instructions>\nAudit this code for edge cases\.\n<\/instructions>/);
  } finally {
    fs.rmSync(fixture, { recursive: true, force: true });
  }
});
