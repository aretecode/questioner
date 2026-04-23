# ChatGPT Questioner App

Open-source OpenAI Apps SDK app for ChatGPT Developer Mode, deployable on Vercel for [`aretecode/questioner`](https://github.com/aretecode/questioner) at `questioner.dev`.

It does one thing:

- ChatGPT can call `present_questionnaire`
- the widget renders a paged multiple-choice questionnaire inside ChatGPT
- the user answers one question at a time with optional custom text
- the widget validates and submits answers through an app-only tool
- ChatGPT continues naturally with the normalized answers

## Current shape

- Official Apps SDK TypeScript stack on Bun runtime:
  - `@modelcontextprotocol/sdk`
  - `@modelcontextprotocol/ext-apps`
  - `McpServer`
  - `registerAppResource`
  - `registerAppTool`
  - Streamable HTTP on `/mcp`
  - minimal Vercel function surface for production deployment
  - prebuilt widget HTML artifact so the server does not assemble CSS and JS at request time
- Widget stack:
  - `@openai/apps-sdk-ui`
  - React 19
  - Tailwind 4
  - Vite-built single widget bundle inlined into the registered HTML resource
- Two tools only:
  - `present_questionnaire`
  - `submit_questionnaire_answers` (app-only)
- Stateless server:
  - no auth
  - no database
  - no persistence
  - no branching workflow engine
  - keeps brochure pages as static HTML instead of function-rendered pages
  - declares explicit widget CSP metadata and strict HTTP CSP headers

## UI behavior

- Large rounded white shell close to the provided screenshots
- One visible question at a time
- Progress header like `1 of 3`
- Large clickable option rows
- Optional custom answer row
- Option-level `(i)` tooltip for descriptions
- Footer with `Dismiss` and `Continue` or final submit

## Install

From the repo root:

```bash
bun install
```

CI and Vercel deployments use `bun install --frozen-lockfile` so dependency changes must be committed with the matching `bun.lock` update.

## Run locally

```bash
bun run start
```

Development watch mode:

```bash
bun run dev
```

If `8787` is already in use:

```bash
PORT=8791 bun run dev
```

If you are editing the widget UI and want automatic bundle rebuilds in a second terminal:

```bash
bun run build:widget:watch
```

Health checks:

```bash
curl http://localhost:8787/
curl http://localhost:8787/health
```

MCP endpoint:

```text
http://localhost:8787/mcp
```

## Preview the UI without ChatGPT

Generate a self-contained local preview HTML file:

```bash
bun run preview:widget
open debug/questioner-preview.html
```

To simulate the ChatGPT timing case where `window.openai.toolOutput` appears after mount:

```bash
bun run preview:widget:delayed
open debug/questioner-preview-delayed.html
```

## Test and checks

```bash
bun run format
bun run lint:biome
bun run lint:oxlint
bun run typecheck
bun run validate:static
bun run test
bun run check
bun run doctor:react
```

## Deploy on Vercel

The intended hosted setup is Vercel for the GitHub repo `aretecode/questioner`, served from `questioner.dev`.

Current recommended production hostname:

```text
https://questioner.dev
```

Deploy command:

```bash
vercel --prod
```

The repo includes its own [vercel.json](./vercel.json) and Vercel API entrypoints under [api](./api).

Production runtime note:

- the repo is Bun-only for local runtime and build scripts
- Vercel only invokes functions for `/mcp` and `/health`
- the landing page, legal pages, logos, CSS, `robots.txt`, and OAuth `.well-known` metadata are served as static assets

## Environment variables

- `PORT`
  - Optional.
  - Defaults to `8787`.
- `QUESTIONER_APP_SECRET`
  - Recommended for any shared or deployed environment.
  - Used to sign the stateless questionnaire submission token.
  - In local non-production development, the app falls back to a process-local ephemeral secret.
  - In production, this env var is required and the MCP route will fail closed if it is missing.
- `QUESTIONER_APP_DOMAIN`
  - Required for hosted deployments; optional only for local development.
  - Overrides `_meta.ui.domain` on the widget resource.
  - If unset locally, the app may use an incoming HTTPS development origin.

## Tool contract

### `present_questionnaire`

Model-visible tool.

Input:

```json
{
  "questionnaireId": "deliverable-scope",
  "title": "Planning pass",
  "intro": "Answer the following so ChatGPT can continue with less ambiguity. Use the last \"Other\" option when you need to type your own answer.",
  "submitLabel": "Continue",
  "dismissLabel": "Dismiss",
  "questions": [
    {
      "id": "core_deliverable",
      "prompt": "What should this planning pass treat as the core deliverable?",
      "required": true,
      "allowCustom": true,
      "customLabel": "Other",
      "customPlaceholder": "Describe the preferred deliverable",
      "options": [
        {
          "id": "core_importer",
          "label": "Core importer",
          "description": "Importer only.",
          "recommended": true
        },
        {
          "id": "breeder_intake",
          "label": "Importer + breeder intake",
          "description": "Importer plus intake workflow."
        }
      ]
    }
  ]
}
```

Output behavior:

- `structuredContent` stays minimal and model-visible
- `_meta.questionnaire` carries the full widget render payload
- `_meta.questionnaire.submitToken` carries the stateless signed submit token

### `submit_questionnaire_answers`

App-only tool.

The widget calls this tool with the questionnaire token plus the final answer set. The server validates the token, normalizes answers, and returns a structured summary plus the follow-up prompt the widget sends back into ChatGPT.

## Docs

- [docs/CONNECT_CHATGPT.md](docs/CONNECT_CHATGPT.md)
- [docs/DEPLOY.md](docs/DEPLOY.md)
- [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md)
- [docs/TEST_PROMPTS.md](docs/TEST_PROMPTS.md)
- [DESIGN.md](DESIGN.md)
- [docs/walkthrough/README.md](docs/walkthrough/README.md)
- [docs/meta/README.md](docs/meta/README.md)
- [AGENTS.md](AGENTS.md)

## Public legal pages

- Landing page: `https://questioner.dev/`
- Privacy policy: `https://questioner.dev/privacy-policy`
- Terms of use: `https://questioner.dev/terms-of-use`
- General bugs and non-sensitive support: `https://github.com/aretecode/questioner/issues`
- Sensitive security reports: `questionnaireappdev@gmail.com`

## Submission bundle

- [docs/meta/public-submission-metadata.md](docs/meta/public-submission-metadata.md)
- [docs/meta/README.md](docs/meta/README.md)

## Official docs baseline

- [Build your MCP server](https://developers.openai.com/apps-sdk/build/mcp-server)
- [Build your ChatGPT UI](https://developers.openai.com/apps-sdk/build/chatgpt-ui)
- [Managing State](https://developers.openai.com/apps-sdk/build/state-management)
- [Reference](https://developers.openai.com/apps-sdk/reference)
- [Connect from ChatGPT](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
- [Test your integration](https://developers.openai.com/apps-sdk/deploy/testing)
