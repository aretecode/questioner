# Deliverables And Checklists

Use this reference when you need a concrete answer structure, reusable templates, or review checklists.

## Contents

- Default Answer Structure
- Use-Case Matrix Template
- Tool Template
- Component Template
- Launch Checklist
- Review Red Flags

## Default Answer Structure

When using this skill for planning or review, prefer this answer shape:
- problem frame
- app profile
- use-case matrix
- tool map
- structured output and state plan
- component plan
- bridge and runtime plan
- auth and security plan
- testing plan
- launch or readiness checklist

## Use-Case Matrix Template

For each scenario, capture:
- user job
- success sentence
- direct prompts
- indirect prompts
- negative prompts
- inline requirement
- write requirement
- persistence requirement

## Tool Template

Use this when planning or reviewing a tool:

```md
### Tool: <domain.action>

Purpose:
Use this when the user wants to ...

Do not use when:
- ...
- ...

Input schema:
- field:
  - type:
  - required:
  - allowed values:
  - notes:

Output (`structuredContent`):
- stable IDs:
- statuses:
- timestamps:
- concise summary fields:

Widget-only `_meta`:
- lookup maps:
- expanded detail:
- rendering helpers:

Annotations:
- readOnlyHint:
- destructiveHint:
- openWorldHint:
- idempotentHint:

Auth:
- noauth / oauth2
- scopes:

Surface:
- none / inline / fullscreen / PiP

Visibility:
- model / app / both
```

## Component Template

Use this when planning or reviewing a widget surface:

```md
### Component: <name>

Primary surface:
- inline / carousel / fullscreen / PiP

Role:
- viewer / editor / multiturn workspace

User actions:
- ...

Required `structuredContent`:
- ...

Required `_meta`:
- ...

Model-visible UI context:
- what should sync through `ui/update-model-context`?

Widget-only state:
- what stays local or in widget-scoped persistence?

Mobile notes:
- ...

Accessibility notes:
- contrast
- focus
- alt text
- text resizing

Failure fallback:
- what happens if the widget fails to load?
```

## Launch Checklist

- P0 use case is clearly useful in ChatGPT
- 5+ direct prompts, 5+ indirect prompts, and negative prompts exist
- tool names and descriptions were reviewed for overlap
- annotations are accurate
- `structuredContent` is concise and stable
- `_meta` contains no secrets or unnecessary PII
- inline and mobile behavior are usable
- fullscreen or PiP is used only when justified
- auth works end to end
- token verification is enforced server-side
- CSP is strict and exact
- logs and correlation IDs exist
- local checks passed
- ChatGPT developer mode passed when feasible
- screenshots and privacy posture match reality

## Review Red Flags

Flag these immediately:
- the widget duplicates core ChatGPT behavior
- the inline card has too many actions
- there is deep navigation or nested scrolling inline
- a tool is too broad or ambiguous
- a side effect is hidden behind a vague name
- auth scopes are broader than the behavior needs
- important state exists only in the widget
- the app breaks down on mobile
