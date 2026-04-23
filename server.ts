import { createServer } from "node:http";

import { APP_NAME, APP_VERSION, DEFAULT_PORT, MCP_PATH } from "./src/constants";
import { routeNodeRequest } from "./src/http-routing";

const port = Number(process.env.PORT ?? DEFAULT_PORT);

const httpServer = createServer((req, res) => {
  void routeNodeRequest(req, res, { env: process.env });
});

let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`Received ${signal}. Shutting down ${APP_NAME}...`);

  await new Promise<void>((resolve) => {
    httpServer.close(() => resolve());
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

httpServer.listen(port, () => {
  console.log(
    `${APP_NAME}@${APP_VERSION} listening on http://localhost:${port}${MCP_PATH}`,
  );
});
