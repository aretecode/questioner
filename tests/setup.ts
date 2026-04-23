import { readFileSync } from "node:fs";

if (!("Bun" in globalThis)) {
  Object.defineProperty(globalThis, "Bun", {
    configurable: true,
    value: {
      file(pathname: string) {
        return new Blob([readFileSync(pathname)]);
      },
    },
  });
}
