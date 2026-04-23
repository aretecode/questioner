# Testing, Review, And Launch

Use this reference when validating behavior, tuning discovery, preparing submission, or planning launch.

## Contents

- Golden Prompt Set
- Local Validation Workflow
- ChatGPT Test Pass
- Release Checklist
- Submission-Ready Posture
- Commerce Default
- Changelog Rule

## Golden Prompt Set

Build a prompt set before release.

Include:
- at least 5 direct prompts
- at least 5 indirect prompts
- negative prompts

For each prompt, define:
- the expected tool
- no-tool cases
- expected arguments
- confirmation behavior
- expected widget surface

Metadata tuning is part of testing, not a docs chore.

## Local Validation Workflow

Run the deepest level that is realistic for the task:

### Level 0: Static Review

Check:
- the archetype is sensible
- the repo shape matches it
- tools are distinct
- resource wiring is coherent
- state boundaries are intentional

### Level 1: Compile Or Syntax Checks

Run the cheapest real check the stack supports:
- TypeScript compile
- build
- lint

### Level 2: Runtime Sanity

If feasible:
- start the MCP server
- confirm `/mcp` responds
- confirm widget assets load

### Level 3: Host Loop

If feasible:
- test with MCP Inspector
- test in ChatGPT developer mode
- verify widget updates after tool results

Always report what was actually run and what was not.

## ChatGPT Test Pass

Use developer mode and confirm:
- the tools appear
- the model selects the right tool
- arguments are sane
- auth flow works
- confirmation flows trigger correctly
- widgets render without console errors
- mobile behavior holds up

Test negative prompts to make sure the app stays quiet when it should.

## Release Checklist

Before launch, confirm:
- tool list matches the actual implementation
- no stale demo paths remain
- `structuredContent` matches `outputSchema`
- widgets render without console errors
- styling is self-contained
- state restore behavior is intentional
- invalid tokens are rejected correctly
- positive prompts work
- negative prompts stay quiet
- wrong-tool cases are explainable against metadata and prompt coverage

## Submission-Ready Posture

Before public submission, have:
- a public HTTPS MCP endpoint
- accurate CSP
- screenshots from real flows
- support contact details
- a privacy policy aligned with real data handling
- demo credentials that work outside your network when auth is required
- test prompts and expected outcomes

Common review failures:
- broken login or inaccessible demo credentials
- tool descriptions that do not match behavior
- UI failures on mobile
- excessive data returned to the model
- vague or misleading metadata
- demo-only reliability
- missing screenshots or privacy disclosures that match real behavior

## Commerce Default

If the app needs monetization, default to external checkout on your own domain unless the docs clearly state that a host-native commerce path is available for the target use case.

Treat commerce policy as changeable. Re-check current official docs before launch.

## Changelog Rule

Before release, re-check the Apps SDK changelog and any docs pages tied to:
- host APIs
- auth behavior
- state persistence
- file helpers
- submission requirements
- monetization flows

Do not rely on stale memory for release-sensitive platform behavior.
