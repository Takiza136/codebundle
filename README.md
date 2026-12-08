# codebundle

Zero-dependency codebase context packer & token estimator for LLM prompts (ChatGPT, Claude, Gemini).

## Why codebundle?

When asking an LLM to debug or refactor a project, copying files manually wastes time—and dumping an entire repository wastes context tokens on lockfiles, build outputs, blank lines, and binaries.

`codebundle` packs selected source files into a clean, structured **XML** or **Markdown** prompt bundle with:

- **Smart ignore defaults:** Automatically skips `node_modules`, `.git`, `dist`, `.next`, lockfiles, and binary assets.
- **Per-file token estimation:** Quickly spot heavy files before hitting your model's context limit.
- **Optional compact mode:** Trims trailing whitespace and collapses excessive blank lines to save tokens without breaking code readability.
- **Directory tree header:** Gives the LLM an instant mental map of your project structure.

## Roadmap

- [x] Core zero-dependency packer engine (`lib/packer.mjs`) + unit tests
- [ ] Zero-dependency Node CLI (`scripts/codebundle.mjs`) + `SKILL.md`
- [ ] Client-side Web Playground (drag & drop folder, token budget presets, 1-click copy/export)

## Run Tests

```bash
npm test
```

## License

MIT © 2026 Taqiyuddin Dzaky
