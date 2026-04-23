# Tool And Surface Design

Use this reference when defining tools, metadata, and widget surfaces.

## Contents

- Tool Design Rules
- Description Pattern
- Metadata And Hints
- Standard Read-Only Tool Pattern
- Surface Selection
- ChatGPT-Native UX Rules
- High-Value Patterns
- Anti-Patterns

## Tool Design Rules

Treat tools as the product contract.

Required defaults:
- give each tool one job
- keep names action-oriented and unambiguous
- split list or search from mutate
- split reversible from destructive actions when possible
- keep required inputs minimal
- return stable IDs for follow-up calls
- never request broad context "just in case"

For every tool, define:
- name
- title
- description
- input schema
- output schema
- auth policy
- UI resource mapping
- annotations
- failure modes
- retry safety

## Description Pattern

Descriptions should start with:
- `Use this when the user wants to ...`

Also include:
- disallowed cases when overlap is likely
- parameter guidance
- examples or constrained enums when helpful

Good pattern:

```txt
Use this when the user wants to view tasks in a workspace.
Do not use this when the user wants to create, edit, or complete a task.
```

## Metadata And Hints

Use annotations strictly:

### `readOnlyHint`

Set `true` only when the tool reads or computes and does not mutate anything.

### `destructiveHint`

Set `true` when the action can cause irreversible loss or hard-to-undo side effects.

### `openWorldHint`

Set `true` when the action affects public internet state or systems outside a closed private boundary.

Do not hide side effects behind vague descriptions.

### `idempotentHint`

Set this when a retry should safely produce the same effective outcome.

## Standard Read-Only Tool Pattern

When the app is connector-like, company-knowledge oriented, or sync-oriented, default to standard `search` and `fetch` tools instead of inventing custom read-only equivalents.

This improves tool selection because the model already understands these shapes well.

## Surface Selection

Pick the smallest surface that makes the action legible.

### Inline Card

Use for:
- one compact result
- one decision
- one or two actions

Avoid for:
- tabs
- deep drill-downs
- nested flows
- internal scrolling

### Carousel

Use for:
- 3-8 similar choices
- light metadata
- visual selection

Avoid for:
- long descriptions
- uneven item structure
- more than one real CTA per item

### Fullscreen

Use for:
- browsing
- editing
- maps
- multi-step interaction

Rules:
- assume the ChatGPT composer remains visible
- do not clone the full website
- keep navigation shallow

### PiP

Use only for:
- ongoing sessions
- game-like or live interaction

Avoid for static content or one-shot workflows.

## ChatGPT-Native UX Rules

- prefer one signature inline surface
- keep action counts low
- avoid nested scrolling
- avoid ornamental UI chrome
- use system fonts and colors for structure
- use brand treatment only as an accent
- never add the app logo inside the widget output
- assume the widget may be used without the user ever opening fullscreen

Accessibility is mandatory:
- WCAG AA contrast
- alt text
- resilient text scaling
- keyboard focus visibility

## High-Value Patterns

### Query -> Result -> Follow-up

Best for:
- status
- lookup
- summaries
- recommendations

Shape:
- one read-only tool
- one compact result
- stable IDs for follow-up actions

### Search -> Choose -> Act

Best for:
- booking
- ordering
- shopping
- triage

Shape:
- one search or list tool
- one write tool
- explicit confirmation on writes

### Explore Inline, Deepen Fullscreen

Best for:
- maps
- browsing
- media exploration
- editors

Shape:
- inline preview
- one fullscreen escalation path

### Human-In-The-Loop Write Path

Best for:
- messages
- admin actions
- publishing
- external side effects

Shape:
- preview tool
- confirm tool
- accurate `openWorldHint`
- destructive labeling where relevant

## Anti-Patterns

Do not:
- port the whole product
- create kitchen-sink tools
- rely on vague descriptions
- use fullscreen to compensate for poor information architecture
- store business truth in widget state
- bury the only useful action behind fullscreen when inline completion is feasible
- expose secrets or internal telemetry in normal results
- request broad permissions up front
- ignore mobile
- ignore negative prompts
