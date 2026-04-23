# Connect in ChatGPT

Use this file for Developer Mode setup.

## 1. Start the app locally

From the repo root:

```bash
bun run start
```

That command rebuilds the `@openai/apps-sdk-ui` widget bundle before starting the MCP server.

Confirm:

```bash
curl http://localhost:8787/health
```

## 2. Deploy it to Vercel

Private Developer Mode should use the stable Vercel host instead of a temporary tunnel.

From the repo root:

```bash
vercel --prod
```

Attach the hostname to the Vercel project:

```bash
vercel domains add questioner.dev questioner
```

Stable production host:

```text
https://questioner.dev
```

MCP endpoint:

```text
https://questioner.dev/mcp
```

## 3. Add the app in ChatGPT Developer Mode

Open ChatGPT, then use the custom app or connector creation flow in settings.

Paste the public HTTPS MCP endpoint:

```text
https://questioner.dev/mcp
```

Notes:

- Some product surfaces still say `connector` while newer docs say `app`.
- After changing tool metadata or widget resource behavior, refresh or reconnect the app in ChatGPT.
- The widget declares an explicit Apps SDK `_meta.ui.csp` with no external `connectDomains` or `resourceDomains`, so Developer Mode CSP enforcement matches the intended production policy.
- The production runtime is Bun-only, while the app still uses the official Apps SDK TypeScript packages.

## 4. Verify the app loaded

After the app is connected:

1. Start a new chat.
2. Use one of the prompts in [TEST_PROMPTS.md](TEST_PROMPTS.md).
3. Confirm the model can call `present_questionnaire`.
4. Confirm the widget renders inline.
5. Confirm:
   - previous and next navigation works
   - the info icon opens a tooltip
   - the final submit continues the conversation naturally

## 5. Local inspector

Optional local sanity check before ChatGPT:

```bash
bunx @modelcontextprotocol/inspector@latest --transport http --server-url http://localhost:8787/mcp
```

## Troubleshooting

- If ChatGPT cannot connect:
  - verify the endpoint ends with `/mcp`
  - verify `curl https://questioner.dev/health` works
  - verify `curl -i https://questioner.dev/mcp` returns the MCP `406 Not Acceptable` JSON response, not a Vercel auth page
- If tools or widget metadata look stale:
  - reconnect or refresh the app inside ChatGPT
- If submission fails after deploy:
  - set `QUESTIONER_APP_SECRET`
  - confirm the Vercel production domain for `questioner.dev` is serving the latest deployment
