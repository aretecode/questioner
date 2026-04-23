---
name: openai-apps-sdk
description: Plan, build, review, refactor, and ship OpenAI ChatGPT apps using the Apps SDK, MCP servers, and widget UIs. Use when Codex needs to decide whether a ChatGPT app is the right product shape, research and scope use cases, design a narrow tool surface, register MCP app resources, build a widget with the MCP Apps bridge, wire auth or state or file-handling boundaries, optimize metadata for tool discovery, or prepare testing, deployment, and submission for a production-ready app.
---

# OpenAI Apps SDK

## Overview

Build Apps SDK apps as conversation-native products: a small tool surface, optional UI, strict metadata, and review-safe auth and privacy boundaries. Prefer MCP-standard patterns first and use ChatGPT-specific extensions only when they materially improve the experience. Treat metadata, state boundaries, and structured outputs as product design, not implementation detail.

## Gather These Inputs First

Before coding or reviewing, gather:
- the user job and success outcome
- 5+ direct prompts, 5+ indirect prompts, and negative prompts
- read, write, destructive, and open-world actions
- the core data model, stable IDs, statuses, and timestamps
- the state map across backend, widget, and cross-session storage
- the surface plan for inline vs fullscreen vs PiP
- the auth and confirmation model
- the launch and submission posture: public HTTPS endpoint, verification status, privacy policy, support contact, screenshots, and reviewer access if public review is in scope

If some inputs are missing, infer the minimum viable set explicitly instead of skipping them.

## Workflow

### 1. Confirm ChatGPT fit before coding

Only build an Apps SDK app when the experience is better because it lives inside ChatGPT.

Good fit:
- conversational planning
- lookup plus action
- guided workflows
- compact structured results
- repeated natural-language follow-up around a small set of actions

Poor fit:
- porting a full SaaS product
- dense dashboards as the primary experience
- long-form browsing
- static embeds with no real interaction

If the request is a poor fit, narrow it before writing code.

### 2. Scope the use cases and prompt set

For each in-scope scenario:
- write a one-sentence success outcome
- capture direct prompts, indirect prompts, and negative prompts
- decide the minimum lovable feature
- decide what must be visible inline
- decide which actions require explicit confirmation
- decide what state must persist

If the use case matrix is weak, the tool plan will be weak too.

### 3. Choose one primary app archetype

State one primary archetype early because it controls repo shape, examples, and validation:
- `tool-only`
- `vanilla-widget`
- `react-widget`
- `interactive-decoupled`
- `submission-ready`

Read [docs-and-archetypes.md](references/docs-and-archetypes.md) before choosing examples or a scaffold.

### 4. Fetch current official docs first

Use `$openai-docs` first whenever it is available. Fetch the baseline Apps SDK pages before coding, then fetch conditional pages for auth, deploy, testing, troubleshooting, submission, or changelog-sensitive work.

Read [docs-and-archetypes.md](references/docs-and-archetypes.md) for the exact docs set, example-selection order, and docs-first workflow.

### 5. Design the tool contract before the UI

Treat tools as the primary product contract.

Required defaults:
- give each tool one job
- split read and write paths
- split safe and destructive actions when possible
- write descriptions that start with `Use this when...`
- include negative cases when tools might overlap
- return stable machine-readable IDs for follow-up calls
- use standard `search` and `fetch` tools for connector-like, sync-oriented, or company-knowledge apps unless there is a strong reason not to
- set `readOnlyHint`, `destructiveHint`, and `openWorldHint` accurately

Read [tool-and-surface-design.md](references/tool-and-surface-design.md) for metadata patterns, annotations, surface choice, high-value patterns, and anti-patterns.

### 6. Pick the smallest UI surface that works

Default to no widget unless the task is meaningfully better with one. If UI is warranted, prefer one inline surface and at most one fullscreen escalation path.

Default rules:
- use inline cards for compact results and one decision
- use carousels only for sparse, repeated choices
- use fullscreen for exploration, editing, or browsing that cannot fit inline
- use PiP only for ongoing sessions
- do not recreate the full product inside ChatGPT
- use system colors and fonts for structure; use brand styling as an accent only

Read [tool-and-surface-design.md](references/tool-and-surface-design.md) before choosing the surface.
Read [ui-design-and-components.md](references/ui-design-and-components.md) when the task includes visual design, component planning, loading states, or `@openai/apps-sdk-ui`.

### 7. Implement MCP-first server and widget boundaries

Default to MCP Apps standards:
- `_meta.ui.resourceUri`
- `RESOURCE_MIME_TYPE`
- `ui/initialize`
- `ui/notifications/tool-input`
- `tools/call`
- `ui/message`
- `ui/update-model-context`
- `ui/*` JSON-RPC over `postMessage`

Use `window.openai` only for ChatGPT-specific capabilities such as file helpers, display-mode changes, host modals, widget-state persistence, or external/open-in-app helpers.

State boundaries:
- business data lives on the server or backend
- UI behavior lives in the widget
- durable cross-session memory lives in backend storage you control

Read [server-widget-state-auth.md](references/server-widget-state-auth.md) for resource wiring, bridge patterns, state rules, CSP, auth, and security posture.

### 8. Treat auth, safety, privacy, and file handling as part of the product

Anything user-specific or mutating should have explicit auth and confirmation behavior.

Required defaults:
- declare auth per tool
- verify tokens server-side on every request
- return `_meta["mcp/www_authenticate"]` when auth is required
- keep CSP exact
- confirm irreversible writes
- return only the data the current request needs
- keep file inputs top-level and explicit
- keep secrets and unnecessary PII out of `structuredContent`, `_meta`, and widget state

Read [server-widget-state-auth.md](references/server-widget-state-auth.md) before building auth-gated or write-capable tools.

### 9. Add observability and debug posture

At minimum, plan for:
- tool call IDs or correlation IDs
- latency measurement
- auth failure logging
- render or CSP failure visibility
- wrong-tool investigation against the golden prompt set

Keep logs useful without dumping raw secrets or unnecessary prompt text.

### 10. Test discovery, rendering, and review readiness

Do not stop at backend correctness. Validate:
- tool selection quality
- argument quality
- widget rendering
- auth and confirmation flows
- mobile behavior
- negative prompts staying quiet

Always build a golden prompt set for positive, indirect, and negative prompts.
For each prompt, record the expected tool or no-tool outcome, the expected arguments, confirmation behavior, and the expected widget surface.

Read [testing-review-and-launch.md](references/testing-review-and-launch.md) for the test workflow, release checklist, review posture, and launch constraints.
Read [deliverables-and-checklists.md](references/deliverables-and-checklists.md) for reusable templates and review checklists.

### 11. Prepare for public submission

Before public submission, make sure:
- the app is complete and not a trial or demo
- the MCP endpoint is public HTTPS and the CSP is exact
- the app has a published privacy policy, support contact details, and screenshots from real flows
- demo credentials work for external reviewers if auth is required
- the publisher identity is verified in the Platform Dashboard
- the connector metadata, tool descriptions, and prompt coverage are current
- `frameDomains` is used only when third-party embedding is essential, because those apps get extra manual review and are often not approved for broad distribution

If you are publishing under an individual name, verify the individual account path first and keep the published identity consistent with the dashboard identity.

## Output Expectations

When using this skill, usually produce:
- the job to be done and why ChatGPT is or is not the right surface
- the app profile: read/write/destructive/open-world actions, auth posture, and portability stance
- a use-case matrix with direct, indirect, and negative prompts
- the chosen archetype and repo shape
- a tool plan with descriptions, schemas, annotations, auth stance, and UI mapping
- a structured output and state-placement plan
- a surface decision for inline vs fullscreen vs no widget
- an implementation plan or code for the MCP server and widget
- a testing and launch plan
- a validation report that separates static review, local runtime, and host-loop testing

## Anti-Patterns To Catch

Reject or rewrite plans that:
- port a whole website into fullscreen
- create kitchen-sink tools
- hide side effects behind read-sounding tools
- rely on vague metadata
- store business truth in widget state or local storage
- depend on `window.openai` for baseline correctness when MCP-standard methods are enough
- return secrets, debug internals, or unnecessary PII
- ask for broad scopes or broad inputs without a concrete need
- ignore mobile behavior or negative prompts

## Prompt Patterns

- `Use $openai-apps-sdk with $openai-docs to plan a review-ready ChatGPT app for <use case>.`
- `Use $openai-apps-sdk with $openai-docs to design the tool surface first, then scaffold the MCP server and widget.`
- `Use $openai-apps-sdk to review this Apps SDK repo for tool overlap, metadata quality, state boundaries, and submission risk.`
- `Use $openai-apps-sdk with $openai-docs to refactor this demo into a production-ready app with accurate auth, CSP, and testing guidance.`
- `Use $openai-apps-sdk with $openai-docs to turn this product capability into a use-case matrix, tool map, component plan, and launch checklist.`

## References

- Read [docs-and-archetypes.md](references/docs-and-archetypes.md) for the docs-first workflow, canonical docs pages, archetypes, topology, and example selection.
- Read [app-submission-guidelines.md](references/app-submission-guidelines.md) for publication requirements, identity verification, privacy, support, and reviewer posture.
- Read [guides-optimize.md](references/guides-optimize.md) for metadata tuning, prompt-set evaluation, and launch-day iteration.
- Read [tool-and-surface-design.md](references/tool-and-surface-design.md) for tool design, annotations, metadata tuning, surface choice, patterns, and anti-patterns.
- Read [ui-design-and-components.md](references/ui-design-and-components.md) for component planning, visual rules, mobile constraints, and `@openai/apps-sdk-ui` usage guidance.
- Read [server-widget-state-auth.md](references/server-widget-state-auth.md) for server wiring, resource metadata, widget bridge usage, state boundaries, auth, and security defaults.
- Read [testing-review-and-launch.md](references/testing-review-and-launch.md) for golden prompts, local and host-loop testing, launch checks, submission posture, and commerce cautions.
- Read [deliverables-and-checklists.md](references/deliverables-and-checklists.md) for answer structure, tool and component templates, launch checklists, and review red flags.
