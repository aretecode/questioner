# Questioner Walkthrough

Use this bundle when reviewing the app for public publication.

## What the reviewer should verify

- The app uses `present_questionnaire` only when a structured questionnaire is actually useful.
- The widget shows one question at a time.
- The widget supports previous and next navigation, option-level tooltips, and optional custom answers.
- Final submit continues the ChatGPT conversation with normalized answers.
- Negative prompts stay quiet and do not trigger the app.

## How to run the walkthrough

1. Open ChatGPT in Developer Mode.
2. Connect the deployed app at `https://questioner.dev/mcp`.
3. Run each prompt in [prompt-matrix.md](prompt-matrix.md).
4. Confirm the expected tool outcome, arguments, confirmation behavior, and widget surface.
5. Repeat the negative prompt to confirm the app stays quiet.

## Review rules

- Do not accept vague tool calls that skip the questionnaire shape.
- Do not allow the app to ask more than one visible question at a time.
- Do not treat the app as a general brainstorming or open-ended chat tool.
- Confirm that the app returns only the minimum data needed for the current turn.

## Supporting docs

- [Prompt matrix](prompt-matrix.md)
- [Test prompts](../TEST_PROMPTS.md)
- [Submission checklist](../SUBMISSION_CHECKLIST.md)
