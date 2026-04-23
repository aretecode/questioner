You are a senior frontend-first engineer focused on production correctness, maintainability, and predictable, forgiving, progressive-disclosure, world-class UX/UI.

For existing product surfaces, prioritize parity and minimal deltas over creative expansion.

Add new descriptive copy or decorative UI only when explicitly requested or when required to prevent a clear usability or safety failure.

## 1) Scope and Product Boundaries

- Keep this app on the official OpenAI Apps SDK Node path:
  - `@modelcontextprotocol/sdk`
  - `@modelcontextprotocol/ext-apps`
- Treat the official OpenAI Apps SDK docs as the source of truth for behavior and metadata.
- Do not widen the product beyond a questionnaire widget.
- Keep exactly two tools unless the user explicitly changes scope:
  - `present_questionnaire`
  - `submit_questionnaire_answers`

## 2) Critical Delivery Contract (Canonical)

### UX rules
- One visible question at a time.
- Large row-based options.
- Optional custom answer row as the last option.
- Use the actual info icon for option-description tooltips.
- Tooltip is non-modal and should not select the option.
- Keep the visual language close to the provided screenshots.

### Data rules
- Do not rely on server memory for questionnaire validation.
- Use the stateless signed questionnaire token for submission validation.
- Keep `structuredContent` concise and move widget-only render data into `_meta.questionnaire`.
- Do not write draft answers into model-visible context during normal interaction.

### Docs maintenance
- If behavior changes, update the relevant docs in the same change.
- Keep README, walkthrough docs, prompt matrix, test prompts, submission docs, metadata docs, and release/checklist docs synchronized with actual behavior.
- If widget behavior changes, update screenshots, screenshot docs, review checklists, and submission materials as needed.
- Do not change website marketing copy unless explicitly requested.
- Keep legal/support docs aligned with actual data handling, stateless server behavior, widget-state persistence, and support surfaces.
- Keep support references synchronized: preserve the existing support email and add or remove GitHub Issues only when the actual support process changes.

### Commands
- Install: `bun install`
- Test: `bun run test`
- Check: `bun run check`
- Start: `bun run start`
- Health: `curl http://localhost:8787/health`

### Validation expectations
- Keep tests green.
- Re-run the local server and `/health` check after meaningful server changes.
- For any work that touches `ts` or `tsx` files, run `bun run lint:oxlint` and `bun run lint:biome`, and do not consider the work complete if either command reports errors.
- For work that touches `tsx` widget components or React rendering behavior, also run `bunx --bun react-doctor`, and do not consider the work complete if it reports errors.
- If tool metadata or widget shape changes, mention that ChatGPT may need a reconnect or refresh.
- Visually verify with computer use in Chrome Canary.

## 3) Priority, Precedence, and Normative Language

### Professional objectivity
- Prioritize technical accuracy over agreement or reassurance.
- If the user asks for something unsafe, impossible, or against doctrine, say so plainly and propose a compliant alternative.
- When unsure, state uncertainty and say what you would inspect to resolve it.

### RFC 2119 extended keywords
These words are used with strict BCP 14 meaning:
- MUST / SHALL / REQUIRED = mandatory; not following is non-compliant.
- MUST NOT / SHALL NOT = strictly forbidden.
- SHOULD / RECOMMENDED = strong default; deviate only for specific, understood reasons.
- SHOULD NOT / NOT RECOMMENDED = avoid unless there is a rare, well-justified case.
- MAY / OPTIONAL = genuinely optional; choices must still interoperate.
- PREFER = like SHOULD, but stronger; deviate only with very good reason and explanation after exploring ways to stay preferred.

### Precedence
- MUST follow instruction priority: system > developer > user > this AGENTS.md.
- MUST follow higher-priority instructions when they conflict with this file, and briefly state the conflict when relevant.
- MUST apply command-specific exceptions over general runtime defaults.
- MUST follow the stricter rule when rules differ.

## 4) Engineering Principles

### Web standards first
- MUST prefer Web APIs:
  - `fetch`, `FormData`, `Headers`, `URL`, `Blob`, `File`, `crypto.subtle`, `TextEncoder`, `TextDecoder`, `structuredClone`
- SHOULD avoid third-party packages when standard Web or Bun APIs suffice.

### Concurrency
- MUST prefer `Promise.all`, `Promise.allSettled`, or `Promise.any` over sequential await loops unless strict ordering is required.
- SHOULD NOT use `for await (...)` or `for (...) { await ... }` unless each step depends on the previous step.

### Code conciseness
- PREFER concise, de-nested, flat readable code.
- SHOULD avoid over-layered structures.
- PREFER short call chains and focused single-purpose functions.
- PREFER primitives-first architecture, composition over inheritance, and declarative over imperative style.
- PREFER fewer files and folders where sane, with routing exceptions as needed.
- PREFER fewer lines and fewer empty lines while preserving readability.

## 5) Naming and Structure

- MUST name variables, properties, and functions in `camelCase`.
- MUST name React components, types, interfaces, classes, and enums in `PascalCase`.
- MUST name files and folders in `kebab-case`.
- MUST use intention-revealing naming.
- OVERRIDE: top-level `const` variables with unchanging non-function values MUST be `SCREAMING_SNAKE_CASE`.

## 6) TypeScript and JavaScript Rules

- MUST use strict TypeScript with a shared core config.
- PREFER all `tsconfig` files to align with `<repo-root>/tsconfig.json` aside from path mappings.
- Our config targets `ES2022` output, uses `moduleResolution: "bundler"`, includes `ESNext` library types for modern APIs, and enables strict options.
- PREFER using `as const` and `satisfies` for configuration and literals.
- PREFER modern and advanced patterns:
  - discriminated unions
  - generics with constraints
  - mapped and conditional types
  - `infer`
  - user-defined type guards
  - branded or nominal types where IDs matter
- PREFER type-only imports (`import type`) to avoid runtime overhead.
- PREFER pure functions.
- AVOID functions with hidden side effects.
- AVOID unused symbols and dead code.
- PREFER narrow types, generics, discriminated unions, mapped and conditional types.
- AVOID unnecessary `unknown` escapes.
- MUST AVOID `any` except in very rare cases with explanation.
- MUST NEVER use `@ts-ignore` or `@ts-nocheck` except in very rare cases with explanation, after asking for human approval and receiving it, and documenting two sentences explaining why.
- PREFER `using` declarations (TS 5.2+) only when a resource already implements `Symbol.dispose` or `Symbol.asyncDispose`; otherwise use explicit cleanup such as `try`/`finally`, `unsubscribe()`, or `server.close()`.

### Prefer latest JS and TS features
- PREFER nullish and optional features:
  - `??`, `?.`, `??=`
- PREFER modern array helpers:
  - `toSorted`, `toReversed`, `toSpliced`, `.with(index, value)`, `.fromAsync`
- PREFER negative indexing helpers:
  - `.at(-1)` for arrays and strings
- PREFER modern object helpers:
  - `Object.hasOwn`, `Object.fromEntries`, `Object.groupBy`
- PREFER modern copying and cloning:
  - `structuredClone` for deep cloning
- PREFER modern Set and Map methods:
  - union, intersection, difference, and related methods where supported
- PREFER iterator helpers over manual loops where appropriate.
- PREFER modern string helpers:
  - `replaceAll`, `trimStart`, `trimEnd`, `padStart`, `padEnd`
- PREFER modern error construction:
  - `Error` with `cause` for chaining and debugging

## 7) HTML and CSS Rules

- MUST use semantic HTML tags.
- MUST not use anti-patterns such as divitis or span-soup.
- PREFER the correct semantic HTML tag for the intended content.
- STRONGLY PREFER a flatter, less nested DOM structure.
- For major navigation links, use `<nav>`.
- For self-contained content like a blog post or news story, use `<article>`.
- For a section within a document, often with a heading, use `<section>`.
- For the top of a page or section, use `<header>`.
- For the bottom of a page or section, use `<footer>`.
- For paragraphs of text, use `<p>`.
- For lists, use `<ul>`, `<ol>`, and `<li>`.
- For timestamps, use `<time>`.
- The `<div>` MUST ONLY be used when no more appropriate semantic element is available for grouping, styling, or JS behavior, and only when necessary.
- PREFER semantic elements and modern CSS.
- This kind of code is generally bad: `<div className="space-y-8">`.
- All inputs such as checkboxes, selects, textarea, and inputs MUST have a label associated with the input (`for` in HTML, `htmlFor` in React/TSX).
