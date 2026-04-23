# Bun docs topic map

This skill does not vendor Bun's `llms` docs. Fetch current docs live when needed.

## Live docs

- Compact reference: `https://bun.com/llms.txt`
- Full reference: `https://bun.com/llms-full.txt`

## Fetch live docs for

- exact CLI flags or package-manager behavior
- exact `Bun.file`, `Bun.write`, `Bun.spawn`, `$`, or stream semantics
- `Bun.serve` route matching, websocket, SSE, TLS, or deployment details
- `bun test` matcher, mock, coverage, snapshot, DOM, or reporter behavior
- `Bun.build`, HTML imports, React, CSS, SSR, or asset behavior
- Node compatibility, migration edge cases, or version-sensitive support

## Do not fetch live docs for

- obvious command defaults already covered in `bun-command-playbook.md`
- simple recommendations where Bun's built-in feature is enough
- generic JavaScript, TypeScript, or React guidance unrelated to Bun
