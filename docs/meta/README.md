# Screenshot bundle

These are real browser captures from the local Questioner preview flow.
They are the images to upload for the ChatGPT app review submission.

Metadata sheet:

- [`public-submission-metadata.md`](public-submission-metadata.md)

Captured frames:

- `01-initial.png` - initial Questioner state with the first question visible.
- `02-tooltip-hover.png` - info tooltip open on the recommended option.
- `03-auto-advanced.png` - flow advanced to the next question after choosing an option.
- `04-other-input.png` - custom-answer input filled in on the `Other` row.
- `05-enter-advanced.png` - keyboard submit advanced the flow to the next state.
- `06-cancel-confirmation.png` - cancel confirmation dialog from the live widget flow.

Capture source:

- `debug/capture-widget-states.spec.ts`
- `debug/generate-preview.ts`

How it works:

- Run `bun run preview:widget` to generate `debug/questioner-preview.html`.
- Use the generated preview together with `debug/capture-widget-states.spec.ts` to capture the review screenshots.
- Treat files under `debug/` that are generated preview outputs as disposable local artifacts, not checked-in source files.
