# Public Submission Metadata Sheet

## App identity

- App name: `Questioner`
- Publisher: `Arete Code`
- Product type: ChatGPT Apps SDK app
- Public landing page: `https://questioner.dev/`
- MCP endpoint: `https://questioner.dev/mcp`
- Public logo assets:
  - SVG: `https://questioner.dev/questioner-logo.svg`
  - PNG fallback: `https://questioner.dev/questioner-logo-156.png`

## Public description

Questioner lets ChatGPT ask structured questions one at a time, capture optional custom answers, and return normalized answers back into the conversation.

## Dashboard metadata to use

- Title: `Questioner`
- Short description: `Ask structured questions in chat`
- App icon / logo: use `questioner-logo.svg` by default and `questioner-logo-156.png` only where a raster fallback is required.
- Category: `Productivity`
- Capabilities:
  - `Widgets`
  - `Structured input`
  - `Connector tool calls`
- Developer: `Arete Code`
- Website: `https://questioner.dev/`
- Version: `1.0.0`
- Privacy policy: `https://questioner.dev/privacy-policy`
- Terms of service: `https://questioner.dev/terms-of-use`

## Public support and policy links

- Support: `mailto:questionnaireappdev@gmail.com`
- General bugs and non-sensitive support: `https://github.com/aretecode/questioner/issues`
- Privacy policy: `https://questioner.dev/privacy-policy`
- Terms of use: `https://questioner.dev/terms-of-use`

## Reviewer materials

- Screenshot bundle: [`docs/meta/README.md`](README.md)
- Reviewer walkthrough: [`walkthrough/README.md`](../walkthrough/README.md)
- Prompt matrix: [`walkthrough/prompt-matrix.md`](../walkthrough/prompt-matrix.md)

## Review posture

- Tools:
  - `present_questionnaire`
  - `submit_questionnaire_answers`
- No auth wall on the MCP endpoint
- No database-backed answer store
- Stateless submission validation through a signed questionnaire token
- Public landing and legal pages are indexable; widget-only, MCP, health, and non-public app surfaces stay noindexed

## Notes for submission

- Keep the dashboard app name and description aligned with the values above.
- Keep the uploaded dashboard icon aligned with the hosted SVG logo, with the 156px PNG only as the fallback asset.
- Use the screenshot bundle from `docs/meta/` for the review upload.
- Use the landing page root URL when reviewers ask for the app home page.
- Keep support metadata aligned with both the existing email address and GitHub Issues for general non-sensitive reports.
