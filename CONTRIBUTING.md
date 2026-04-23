# Contributing

Thanks for helping improve Questioner. This repo is intentionally narrow: a Bun-native OpenAI Apps SDK questionnaire app with exactly two tools.

## Local Setup

```bash
bun install
bun run check
```

Use Bun for installs, scripts, tests, and local runtime. Do not add npm, pnpm, or Yarn lockfiles.
CI and Vercel use `bun install --frozen-lockfile`, so commit `bun.lock` whenever dependency manifests change.

## Development Rules

- Keep the app on `@modelcontextprotocol/sdk` and `@modelcontextprotocol/ext-apps`.
- Keep the tool surface limited to `present_questionnaire` and `submit_questionnaire_answers` unless scope is explicitly changed.
- Keep questionnaire validation stateless and based on the signed questionnaire token.
- Keep widget-only render data in `_meta.questionnaire`; keep `structuredContent` concise.
- Do not store draft answers in model-visible context during normal widget interaction.
- Preserve existing public marketing wording unless a change is explicitly requested.

## Docs And Tests

If behavior changes, update the relevant docs in the same change. At minimum, re-check the README, walkthrough docs, prompt matrix, test prompts, submission docs, metadata docs, and legal/support pages when they describe the touched behavior.

Before opening a pull request, run:

```bash
bun run build:widget
bun run lint
bun run typecheck
bun run test
```

If server routing or MCP behavior changes, also start the server and check:

```bash
bun run start
curl http://localhost:8787/health
```
