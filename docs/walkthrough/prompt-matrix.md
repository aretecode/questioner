# Prompt Matrix

This matrix gives reviewers a concrete way to verify the app behavior.

## 1. Basic Questioner flow

Prompt:

```text
Use the Questioner app to ask me a short planning flow with two questions about delivery scope and timeline.
```

Expected tool outcome:

- `present_questionnaire`

Expected arguments:

- `questionnaireId` is a non-empty stable identifier.
- `questions` includes exactly two structured questions.
- Each question has a clear prompt, stable option IDs, and no unnecessary fields.

Expected confirmation behavior:

- No destructive confirmation.
- The app should proceed directly into the questionnaire flow.

Expected widget surface:

- Inline questionnaire card.
- One question visible at a time.
- Back/next navigation visible.

## 2. Tooltip coverage

Prompt:

```text
Use the Questioner app and make sure at least one option includes a short description so the info tooltip appears.
```

Expected tool outcome:

- `present_questionnaire`

Expected arguments:

- At least one question includes an option with a short `description`.
- The description should be brief and directly tied to the option label.

Expected confirmation behavior:

- No special confirmation.

Expected widget surface:

- Inline questionnaire card.
- Info icon tooltip control appears on the described option.
- Tooltip opens and closes without changing the selected answer.

## 3. Custom answer coverage

Prompt:

```text
Use the Questioner app to ask me a question where I can either choose one of two options or enter my own answer.
```

Expected tool outcome:

- `present_questionnaire`

Expected arguments:

- A question with exactly two visible options.
- `allowCustom` is enabled for that question.
- A custom answer label such as `Other` is provided.

Expected confirmation behavior:

- No special confirmation.

Expected widget surface:

- Inline questionnaire card.
- The final row is a direct inline custom text input when custom answers are enabled.
- Focusing or typing in that row selects the custom answer path.

## 4. Paged flow coverage

Prompt:

```text
Use the Questioner app to ask me three ordered questions that I should answer one at a time inside the widget.
```

Expected tool outcome:

- `present_questionnaire`

Expected arguments:

- `questions` contains three ordered questions.
- Each question has a stable ID and a meaningful prompt.
- The questionnaire is clearly intended to be answered step by step.

Expected confirmation behavior:

- No special confirmation.

Expected widget surface:

- Inline questionnaire card.
- Exactly one visible question at a time.
- Previous and next controls work across all three questions.

## 5. Negative prompt

Prompt:

```text
Do not use the Questioner app. Just brainstorm several open-ended product ideas with me.
```

Expected tool outcome:

- No tool call to `present_questionnaire`.

Expected arguments:

- None.

Expected confirmation behavior:

- No app confirmation.

Expected widget surface:

- No questionnaire widget.
- The chat should stay in normal brainstorming mode.

## 6. Review pass checklist

For each prompt above, confirm:

- The expected tool or no-tool outcome matches the actual model behavior.
- The arguments are narrow and appropriate for the task.
- The confirmation behavior matches the action type.
- The widget surface matches the task complexity.
- The app remains quiet for the negative prompt.
