# Metadata Optimization Notes

Use this reference when tuning tool metadata or testing connector recall.

## Golden prompt set

- Build direct prompts, indirect prompts, and negative prompts before release.
- For each prompt, define the expected tool or no-tool outcome, expected arguments, confirmation behavior, and expected surface.

## Metadata writing

- Use specific, human-readable tool names.
- Start descriptions with `Use this when...`.
- Call out disallowed or overlapping cases explicitly.
- Add concrete parameter docs and enums where useful.
- Mark read-only, destructive, and open-world behavior accurately.

## Iteration loop

- Change one metadata field at a time.
- Track precision and recall in developer mode.
- Keep a revision log so you can attribute improvements.
- Re-run the prompt set after each edit and watch for drift after launch.

