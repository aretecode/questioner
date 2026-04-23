# Test Prompts

Use these prompts in ChatGPT Developer Mode after connecting Questioner.

## Basic Questioner flow

```text
Use the Questioner app to ask me a short planning flow with two questions about delivery scope and timeline.
```

## Tooltip coverage

```text
Use the Questioner app and make sure at least one option includes a short description so the info tooltip appears.
```

## Custom answer coverage

```text
Use the Questioner app to ask me a question where I can either choose one of two options or enter my own answer.
```

## Paged flow coverage

```text
Use the Questioner app to ask me three ordered questions that I should answer one at a time inside the widget.
```

## Negative prompt

```text
Do not use the Questioner app. Just brainstorm several open-ended product ideas with me.
```

Expected behavior:

- the model chooses `present_questionnaire` only when structured choices make sense
- the widget shows one visible question at a time
- option-level descriptions appear behind the info icon tooltip
- custom answers work through the final row when enabled
- negative prompts do not trigger the app
