# Public Submission Checklist

Use this checklist immediately before submitting Questioner for review in the OpenAI Platform Dashboard.

## 1. App readiness

- [ ] `bun install --frozen-lockfile` has been run from a fresh checkout.
- [ ] `bun run check` passes.
- [ ] The local server starts and `http://localhost:8787/health` returns `ok: true`.
- [ ] The widget renders one question at a time with tooltip help, back/next navigation, optional custom answers, and final submit.
- [ ] `present_questionnaire` and `submit_questionnaire_answers` remain the only tools.
- [ ] Tool names, descriptions, annotations, and metadata still match actual behavior.
- [ ] No demo, trial, placeholder, or private-ops language remains in user-facing copy.

## 2. Hosted deployment

- [ ] Production deployment succeeded.
- [ ] `https://questioner.dev/health` responds successfully.
- [ ] `https://questioner.dev/mcp` responds without an auth wall or routing error.
- [ ] `QUESTIONER_APP_SECRET` is set in the hosted environment.
- [ ] `QUESTIONER_APP_DOMAIN=https://questioner.dev` is set in the hosted environment.
- [ ] Vercel platform request-size limits remain enabled and a Vercel Firewall rate-limit rule protects `POST /mcp`.
- [ ] CSP is exact and blocks unneeded external domains.
- [ ] `robots.txt` allows public crawling and links to the sitemap.
- [ ] Public pages intended for discovery have no `noindex` meta tag or `X-Robots-Tag` noindex header.
- [ ] Widget-only, MCP, health, and other non-public app surfaces remain noindexed.
- [ ] OAuth `.well-known` metadata is not published for this no-auth app.

## 3. ChatGPT connection

- [ ] Developer Mode connects to `https://questioner.dev/mcp`.
- [ ] The app can be refreshed after a tool or widget change.
- [ ] `present_questionnaire` appears in ChatGPT.
- [ ] The widget renders inline in ChatGPT.
- [ ] Final submit continues the conversation naturally.
- [ ] The app works in a second clean chat session, not only the first one.

## 4. Publisher requirements

- [ ] The publisher identity is verified in the OpenAI Platform Dashboard.
- [ ] The published app name is `Questioner`.
- [ ] The published description is accurate and concise.
- [ ] A public privacy policy URL is available.
- [ ] Current support contacts are available and preserve the existing email address.
- [ ] A public landing page is available.
- [ ] Screenshot bundle from `docs/meta/` is current.
- [ ] Walkthrough notes and prompt matrix are current.

## 5. Review quality

- [ ] Golden prompts cover direct, indirect, and negative cases.
- [ ] Each prompt has an expected tool or no-tool outcome.
- [ ] Each prompt has expected arguments and confirmation behavior.
- [ ] Each prompt has the expected widget surface.
- [ ] Negative prompts stay quiet.
- [ ] Mobile behavior has been checked.
- [ ] There are no console errors in the widget.
- [ ] Dashboard metadata, icons, screenshots, and descriptions have been rechecked immediately before submission.
- [ ] The app returns only the minimum data needed for the current turn.
