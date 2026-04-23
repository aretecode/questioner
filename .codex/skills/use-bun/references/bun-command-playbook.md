# Bun command playbook

Fast defaults for common Bun tasks. Fetch live docs when exact flags or behavior matter.

## Package management

- Install dependencies: `bun install`
- Add runtime dependency: `bun add <pkg>`
- Add dev dependency: `bun add -d <pkg>`
- Remove dependency: `bun remove <pkg>`
- Update dependencies: `bun update`
- Run a package script: `bun run <script>`
- Run a one-off CLI: `bunx <tool>`

## Runtime

- Run an entrypoint: `bun run src/index.ts`
- Watch an entrypoint: `bun --watch src/index.ts`
- Read file text: `await Bun.file(path).text()`
- Read JSON: `await Bun.file(path).json()`
- Write output: `await Bun.write(path, data)`
- Spawn process: `Bun.spawn([...])`
- Run shell command: ``await $`cmd` ``

## Server

- Small HTTP service: `Bun.serve({ fetch(req) { ... } })`
- Prefer direct route dispatch for tiny apps.
- Add a framework only when routing, middleware, or ecosystem needs justify it.

## Testing

- Run tests: `bun test`
- Watch tests: `bun test --watch`
- Run one file: `bun test path/to/file.test.ts`
- Filter by test name: `bun test --test-name-pattern "name"`

## Build

- Use `Bun.build(...)` for Bun-native bundling.
- Use Bun HTML imports when the app already fits that model.
- Keep existing framework builds when the framework is the product contract.
