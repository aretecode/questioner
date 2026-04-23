# Server, Widget, State, And Auth

Use this reference when implementing the MCP server, widget bridge, state boundaries, auth, and security posture.

## Contents

- MCP Server Responsibilities
- Resource Registration Rules
- Result Shape
- Widget Bridge Defaults
- State Boundaries
- File Workflows
- Observability
- Auth Defaults
- Auth Error Contract
- Security And Privacy Defaults

## MCP Server Responsibilities

The server should:
- expose `/mcp`
- register tools
- register widget resources
- validate inputs and outputs
- enforce auth and scopes
- return structured results intentionally

Keep handlers idempotent when possible because the model may retry calls.

## Resource Registration Rules

Keep these in sync:
- `registerAppResource(...)`
- `contents[].uri`
- `_meta.ui.resourceUri`

Use:
- `RESOURCE_MIME_TYPE`

Treat the resource URI as a cache key. Version it when widget assets change.

Use exact CSP:
- `_meta.ui.csp.connectDomains`
- `_meta.ui.csp.resourceDomains`

Avoid `frameDomains` unless embedded subframes are core to the product.

Set:
- `_meta.ui.domain` for submission-ready apps
- `"openai/widgetDescription"` when the widget meaningfully explains the UI to the model

## Result Shape

Default result contract:
- `structuredContent` for model-visible structured data
- `content` for compact human-readable narration
- `_meta` for widget-only or sensitive data that should not become normal model context

Keep `structuredContent` small and intentional.

## Widget Bridge Defaults

Prefer MCP-standard UI bridge methods first:
- `ui/initialize`
- `tools/call`
- `ui/message`
- `ui/update-model-context`
- `ui/notifications/tool-input`
- `ui/notifications/tool-result`

Render from `structuredContent`, not from ad hoc DOM state.

Use `window.openai` only when you need ChatGPT-specific host features such as:
- file upload helpers
- widget-state persistence
- display-mode changes
- host modals
- open-external or open-in-app behavior

Always feature-detect host extensions before calling them.

## State Boundaries

Split state intentionally:

### Business Data

Keep it on the server or backend. This is the source of truth.

### UI State

Keep it in the widget instance. This covers ephemeral view behavior.

### Cross-Session State

Keep it in backend storage you control.

Do not use local storage as a source of truth.

If ChatGPT widget-state persistence helps, treat it as an optional convenience layer, not product data storage.

If the widget works with images and follow-up reasoning matters, use the structured widget-state shape with:
- `modelContent`
- `privateContent`
- `imageIds`

## File Workflows

If a tool accepts files, declare top-level file params with:
- `_meta["openai/fileParams"]`

The expected file object shape is:

```json
{
  "download_url": "https://...",
  "file_id": "file_..."
}
```

When using ChatGPT-specific file helpers, feature-detect:
- `window.openai.uploadFile`
- `window.openai.selectFiles`
- `window.openai.getFileDownloadUrl`

Keep file IDs stable and only expose them to the model when follow-up reasoning needs them.

## Observability

Capture enough evidence to debug real failures:
- tool or request correlation IDs
- latency
- auth failures
- render or CSP failures
- widget-only exceptions

Redact secrets and unnecessary PII from logs.

## Auth Defaults

Authenticate anything user-specific or mutating.

Default model:
- OAuth 2.1 aligned with the MCP authorization spec

Expected pieces:
- protected resource metadata
- authorization server metadata
- dynamic client registration
- PKCE with `S256`
- token verification on every request
- per-tool `securitySchemes`

Declare auth per tool, not just globally.

Typical scheme set:

```ts
securitySchemes: [
  { type: "noauth" },
  { type: "oauth2", scopes: ["tasks.read"] },
]
```

Mirror tool security schemes in `_meta` when the host expects it.

## Auth Error Contract

When auth is required, return an error result carrying:
- `_meta["mcp/www_authenticate"]`

Use it to trigger linking or re-auth UI instead of inventing a custom error path.

## Security And Privacy Defaults

Apply:
- least privilege
- explicit consent
- server-side validation
- confirmation for irreversible actions
- data minimization

Do not return:
- secrets
- raw session IDs
- internal trace fields
- unnecessary timestamps
- unnecessary PII

Assume hostile input can reach the server. Mitigate with precise schemas, safe defaults, scoped permissions, and confirmation steps for external effects.
