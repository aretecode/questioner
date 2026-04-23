# Deploy

This package is ready for public HTTPS deployment on Vercel with a bundled `@openai/apps-sdk-ui` widget, a prebuilt static widget HTML artifact, and static public pages.

Recommended production host:

```text
https://questioner.dev
```

## Required inputs

- Vercel access to the target project or team
- Public `questioner.dev` domain
- `QUESTIONER_APP_SECRET`
- Repo checkout where `bun install --frozen-lockfile` passes

## One-time setup

Link or create the Vercel project from the repo root:

```bash
vercel link --yes
```

Set a real submission-token secret for production:

```bash
openssl rand -hex 32
```

Then add it to the linked Vercel project:

```bash
vercel env add QUESTIONER_APP_SECRET production
```

Explicit widget domain override:

```bash
vercel env add QUESTIONER_APP_DOMAIN production
```

Use `https://questioner.dev` as the value if you want the widget domain pinned explicitly. For hosted deployments, set this explicitly to the public origin. Local development can omit it.

## Deploy command

From the repo root:

```bash
vercel --prod
```

Attach the `questioner.dev` hostname to the project so the custom domain is treated as a real project domain rather than a protected alias:

```bash
vercel domains add questioner.dev questioner
```

If the domain is already attached, Vercel will keep it assigned to the latest production deployment automatically.

## Local runtime

The package still supports local execution for development:

```bash
PORT=8787
bun run start
```

## Environment variables

Recommended on Vercel:

```bash
QUESTIONER_APP_SECRET=replace-me-with-a-real-random-secret
```

Required for hosted deployments:

```bash
QUESTIONER_APP_DOMAIN=https://questioner.dev
```

## Deployment checklist

1. Install dependencies with `bun install --frozen-lockfile`.
2. Link the repo to the Vercel project.
3. Set `QUESTIONER_APP_SECRET`.
4. Configure a Vercel Firewall rate-limit rule for `POST /mcp`.
5. Deploy with `vercel --prod`.
6. Attach `questioner.dev` to the project.
7. Confirm the health route:

```bash
curl https://questioner.dev/health
```

8. Confirm the MCP endpoint is reachable:

```bash
curl -i https://questioner.dev/mcp
```

You should get an MCP transport response, not a TLS or routing failure.

## Hosting requirements

- Stable public HTTPS endpoint
- Valid TLS certificate
- Static HTML/CSS for `/`, `/privacy-policy`, `/terms-of-use`, `/open-source`, `/robots.txt`, and `/sitemap.xml`
- No OAuth `.well-known` metadata is published for this no-auth app
- Vercel production deployment without auth wall or protection in front of `/mcp`
- Vercel platform request-size limits remain enabled and a Vercel Firewall rate-limit rule protects `POST /mcp`
- Access logs or `vercel logs` for debugging tool calls

Use this exact runtime log command for production debugging:

```bash
vercel logs --project questioner --environment production --since 15m --no-follow --no-branch --expand
```

## Post-deploy smoke test

1. Open ChatGPT Developer Mode.
2. Connect the deployed `https://questioner.dev/mcp` endpoint.
3. Run one prompt from [TEST_PROMPTS.md](TEST_PROMPTS.md).
4. Confirm:
   - `present_questionnaire` is available
   - the widget renders
   - tooltip buttons work
   - the app-only submit tool runs
   - ChatGPT continues naturally after submit

## Notes for later public submission

- Do not submit a preview URL.
- Keep the custom production hostname stable before public review.
- See [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md) for the later public requirements.
