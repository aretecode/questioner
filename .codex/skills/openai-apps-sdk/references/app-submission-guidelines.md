# App Submission Guidelines Notes

Use this reference when preparing an app for public publication in ChatGPT.

## Publication posture

- Public submission is for complete apps, not trials or demos.
- Treat the app as production software: stable, responsive, low-latency, and well-tested.
- If the experience relies on third-party embedding via `frameDomains`, expect extra manual review and limited approval scope.

## Identity and support

- Public submissions must come from verified individuals or organizations.
- If publishing under an individual name, verify the individual account path first and keep the published identity consistent.
- Provide customer support contact details and keep them current.

## Privacy and data handling

- Publish a clear privacy policy that explains what data is collected, why it is collected, who receives it, and what controls users have.
- Minimize collection and response payloads.
- Do not collect restricted data or unnecessary sensitive data.
- Do not request raw chat logs or broad contextual fields just in case.
- Avoid surveillance, tracking, or behavioral profiling unless it is explicitly disclosed and narrowly scoped.

## Metadata and labels

- Keep app names, descriptions, and screenshots accurate.
- Tool labels must match actual behavior.
- Set `readOnlyHint`, `destructiveHint`, and `openWorldHint` correctly.

