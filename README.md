# codebundle

Zero-dependency codebase context packer & token estimator for LLM prompts (ChatGPT, Claude, Gemini).

- **Live Web Playground:** https://codebundle.vercel.app
- **Privacy:** 100% client-side in your browser — no files are ever uploaded.

## Why codebundle?

When asking an LLM to debug or refactor a project, copying files manually wastes time—and dumping an entire repository wastes context tokens on lockfiles, build outputs, blank lines, and binaries.

`codebundle` packs selected source files into a clean, structured **XML** or **Markdown** prompt bundle with:

- **Smart ignore defaults:** Automatically skips `node_modules`, `.git`, `dist`, `.next`, lockfiles, and binary assets.
- **Per-file token estimation:** Quickly spot heavy files before hitting your model's context limit.
- **Optional compact mode:** Trims trailing whitespace and collapses excessive blank lines to save tokens without breaking code readability.
- **Directory tree header:** Gives the LLM an instant mental map of your project structure.

## CLI Usage (Zero Dependencies)

Requires Node.js >= 18:

```bash
# Inspect token breakdown and heaviest files
node scripts/codebundle.mjs . --compact --stats

# Export a clean Markdown bundle with task instructions
node scripts/codebundle.mjs src --format markdown --compact --prompt "Review for edge cases." --out context.md

# Check against a 32K token budget in JSON mode (exits with code 1 if exceeded)
node scripts/codebundle.mjs . --compact --max-tokens 32000 --json
```

AI agents can also read [`SKILL.md`](./SKILL.md) for the recommended token-budget workflow.

## Web Playground (100% Client-Side)

Run locally with Vite:

```bash
npm install
npm run dev
```

Features:
- Drag & drop an entire folder (or pick files / paste snippets) — processed locally in your browser.
- Interactive file checklist sorted by estimated token cost, with per-file usage bars and auto-skipped file disclosure.
- Instant **XML** and **Markdown** preview, **Compact** whitespace trimmer, **Exclude tests** toggle, **Prompt Wrapper presets** (*Code Review*, *Debug*, *Architecture*, *Refactor*, *Custom*), and selectable **8K / 32K / 128K / 200K** token budget meter.
- 1-click **Copy bundle** (`Ctrl+Shift+C`) and **Download `.xml` / `.md`**.

## Roadmap

- [x] Core zero-dependency packer engine (`lib/packer.mjs`) + unit tests
- [x] Zero-dependency Node CLI (`scripts/codebundle.mjs`) + `SKILL.md` + CLI tests
- [x] Client-side Web Playground (drag & drop folder, token budget presets, 1-click copy/export)

## Run Tests

```bash
npm test
```

## License

MIT © 2026 Taqiyuddin Dzaky
