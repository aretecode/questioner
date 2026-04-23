# Docs And Archetypes

Use this reference before choosing a scaffold, examples, or repo shape.

## Contents

- Docs-First Rule
- App Fit Checklist
- Primary Archetypes
- Recommended Topology
- Starting-Point Order
- Standard Planning Output

## Docs-First Rule

Fetch current official Apps SDK docs before writing or reviewing code. Prefer `$openai-docs`; otherwise use the OpenAI developer docs MCP server or the official docs site directly.

Always fetch these baseline pages:
- `https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt/`
- `https://developers.openai.com/apps-sdk/concepts/mcp-server/`
- `https://developers.openai.com/apps-sdk/concepts/ux-principles/`
- `https://developers.openai.com/apps-sdk/concepts/ui-guidelines/`
- `https://developers.openai.com/apps-sdk/plan/use-case/`
- `https://developers.openai.com/apps-sdk/build/mcp-server/`
- `https://developers.openai.com/apps-sdk/plan/components/`
- `https://developers.openai.com/apps-sdk/build/chatgpt-ui/`
- `https://developers.openai.com/apps-sdk/build/examples/`
- `https://developers.openai.com/apps-sdk/plan/tools/`
- `https://developers.openai.com/apps-sdk/reference/`

Fetch these when relevant:
- `https://developers.openai.com/apps-sdk/quickstart/`
- `https://developers.openai.com/apps-sdk/build/auth/`
- `https://developers.openai.com/apps-sdk/build/state-management/`
- `https://developers.openai.com/apps-sdk/build/monetization/`
- `https://developers.openai.com/apps-sdk/deploy/connect-chatgpt/`
- `https://developers.openai.com/apps-sdk/deploy/testing/`
- `https://developers.openai.com/apps-sdk/deploy/`
- `https://developers.openai.com/apps-sdk/deploy/submission/`
- `https://developers.openai.com/apps-sdk/deploy/troubleshooting/`
- `https://developers.openai.com/apps-sdk/guides/optimize-metadata/`
- `https://developers.openai.com/apps-sdk/guides/security-privacy/`
- `https://developers.openai.com/apps-sdk/app-submission-guidelines/`
- `https://developers.openai.com/apps-sdk/changelog/`

Check the changelog before relying on host-specific features, file helpers, checkout flows, or submission-sensitive behavior.

Do not rely on memory alone for current platform behavior. Re-fetch docs when the task depends on the latest feature set or review policy.

## App Fit Checklist

Confirm these before coding:
- the task is materially better because it lives in ChatGPT
- natural language or thread context adds value
- the app can be expressed as 2-6 core actions
- the result fits a compact result, inline widget, or one fullscreen escalation path

Redesign or narrow the request if it mostly wants:
- a full product port
- a dense dashboard
- long-form browsing
- a static embedded page

## Primary Archetypes

Choose one primary archetype and state it explicitly.

### `tool-only`

Use when:
- the user does not need in-ChatGPT UI
- the app is mostly retrieval, sync, lookup, or background actions

Default shape:
- MCP server only

Validation emphasis:
- `/mcp` is reachable
- tools are precise
- no unnecessary widget resource exists

### `vanilla-widget`

Use when:
- a small demo or workshop starter is enough
- a single HTML widget can carry the UI
- speed matters more than a rich component system

Default shape:
- lightweight server plus static widget bundle

Validation emphasis:
- tool results reach the widget
- bridge wiring works
- the widget stays simple

### `react-widget`

Use when:
- the request clearly needs a polished UI
- the surface is component-driven
- the user wants React or richer frontend tooling

Default shape:
- split MCP server and widget app
- shared contracts package when the app is non-trivial

Validation emphasis:
- the build artifact is correctly registered as a resource
- the widget renders from `structuredContent`
- local build and runtime work together

### `interactive-decoupled`

Use when:
- the widget stays mounted across repeated actions
- the app is a board, editor, explorer, map, or stateful workflow
- widget-triggered tool calls are a first-class path

Default shape:
- split server and widget
- data tools separate from render or mutation tools

Validation emphasis:
- state does not remount accidentally
- tool retries are safe
- UI actions work independently of model reruns

### `submission-ready`

Use when:
- the user wants public launch, directory submission, or review readiness

Default shape:
- the smallest repo that still includes deploy, auth, policy, and review-safe concerns

Validation emphasis:
- `_meta.ui.domain`
- exact CSP
- submission artifacts
- external reviewer access

## Recommended Topology

Prefer a monorepo for serious apps:

```txt
apps/
  web/       # public product, docs, account pages
  widget/    # Apps SDK widget bundle
  mcp/       # MCP server exposing /mcp
packages/
  shared/    # schemas, types, domain logic
```

Why this is the best default:
- the widget has different runtime constraints than the public product
- the MCP server should stay isolated from the public web app
- shared contracts reduce schema drift

Strong defaults:
- Bun workspaces
- TypeScript
- React 19 for widget UI
- Tailwind 4 for widget styling
- Zod for schemas
- dedicated Vite widget bundle instead of using Next.js as the widget runtime

## Starting-Point Order

Prefer these sources in order:
1. the closest official Apps SDK example
2. a low-level `@modelcontextprotocol/ext-apps` example when portability or raw MCP wiring matters more than polish
3. a local fallback scaffold only when the examples are a poor fit

Do not invent a large custom scaffold from scratch when a close official example exists.

## Standard Planning Output

Before coding, produce:
- the job to be done
- the reason ChatGPT is the correct surface
- the chosen archetype
- the repo shape
- the tool list
- the UI decision
- the auth posture
- the validation plan
