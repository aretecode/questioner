# Node-to-Bun replacements

Use this when the user wants Bun-only or Bun-first code.

## Prefer replacing layers, not translating them

- `fs.readFileSync(...)` -> `await Bun.file(path).text()` or `.json()` or `.arrayBuffer()`
- `fs.writeFile(...)` -> `await Bun.write(path, data)`
- `child_process.spawn(...)` -> `Bun.spawn([...])`
- shell helper packages -> Bun's `$` shell
- tiny Express server -> `Bun.serve(...)`
- nodemon or simple `node --watch` setup -> `bun --watch ...`
- extra test runner in Bun-first code -> `bun test`
- small bundler glue -> `Bun.build(...)` when it fits

## Keep the existing layer when

- a framework contract depends on it
- compatibility with Node-only packages is the main risk
- the user asks for cross-runtime code
- the Bun-native API would make the code less clear or less portable
