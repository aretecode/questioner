---
name: use-bun
description: Use when Bun is the primary runtime, package manager, server, test runner, bundler, or migration target. Covers bun and bunx commands, Bun.serve, Bun.file, Bun.build, Bun.spawn, Bun.write, Bun shell, Bun test, HTML imports, React with Bun, workers, watch mode, and Node-to-Bun migration. Do not use for generic JavaScript, TypeScript, or React work where Bun is incidental.
---

# Use Bun

Use this skill to choose the Bun-native path with the fewest moving parts.

## Workflow

1. Classify the work:
   - CLI and package management
   - runtime, files, shell, and processes
   - servers, routing, streaming, and websockets
   - tests, DOM tests, watch mode, and CI
   - builds, HTML imports, React, and SSR
   - Node-to-Bun migration
2. Read only the flat reference that matches the task:
   - `references/bun-command-playbook.md` for commands and default choices
   - `references/bun-node-replacements.md` for migration and dependency deletion
   - `references/bun-docs-topic-map.md` for which live Bun docs to fetch
3. For exact API behavior, flags, compatibility, or current support status, fetch Bun docs live:
   - `https://bun.com/llms.txt`
   - `https://bun.com/llms-full.txt`
4. Answer with the Bun-first implementation. Prefer built-in Bun features over Node-era adapters unless the user asks otherwise.

## Defaults

- package manager: `bun install`, `bun add`, `bun remove`, `bun update`
- scripts and CLIs: `bun run <script>` and `bunx <tool>`
- files: `Bun.file(...)` and `Bun.write(...)`
- HTTP: `Bun.serve(...)`
- build: `Bun.build(...)` when the app shape fits
- subprocesses: `Bun.spawn(...)` or Bun's `$` shell
- tests: Bun's test runner before adding another test layer

## Guardrails

- Do not vendor or rely on local copies of `llms.txt` or `llms-full.txt`.
- Do not recreate Bun documentation inside the skill.
- Do not add nested reference folders for this skill; keep references flat.
- State version-sensitive assumptions when behavior may depend on the installed Bun version.
