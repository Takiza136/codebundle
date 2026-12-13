---
name: codebundle
description: Pack a local directory or codebase into a clean, token-budgeted XML or Markdown context bundle for LLM prompts using the zero-dependency scripts/codebundle.mjs CLI.
---

# codebundle — LLM Context Packer Skill

Use this skill when preparing source code context for an LLM prompt, inspecting which files consume the most context tokens, or verifying that a codebase slice fits inside a model's token budget.

## 1. Quick Inspection (Token Breakdown First)

Before dumping an entire directory, inspect file count and top token-heavy files:

```bash
node scripts/codebundle.mjs <target-dir> --compact --stats
```

For structured output suitable for automated workflows or agents:

```bash
node scripts/codebundle.mjs <target-dir> --compact --json
```

## 2. Generate a Clean Prompt Bundle

- **XML (recommended for Claude / structured tool prompts):**
  ```bash
  node scripts/codebundle.mjs <target-dir> --compact --out bundle.xml
  ```
- **Markdown (readable in ChatGPT / GitHub issues / docs):**
  ```bash
  node scripts/codebundle.mjs <target-dir> --format markdown --compact --out bundle.md
  ```
- **Wrap with a task prompt:**
  ```bash
  node scripts/codebundle.mjs <target-dir> --compact --prompt "Review for edge cases and cite exact file paths."
  ```
- **Skip tests to save context budget:**
  ```bash
  node scripts/codebundle.mjs <target-dir> --exclude-tests --compact --out bundle.xml
  ```

## 3. Enforce a Token Budget

Use `--max-tokens <n>` to fail fast (`exit code 1`) when a bundle exceeds the target context window (e.g., `8000`, `32000`, or `128000`):

```bash
node scripts/codebundle.mjs <target-dir> --compact --exclude-tests --max-tokens 32000 --stats
```

If the budget is exceeded, check the top token-heavy files in the output and either narrow `<target-dir>` to the relevant module or lower `--max-file-kb`.
