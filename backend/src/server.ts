import http from "http";
import { createApp } from "./app";
import { env } from "./config/env";
import { initSocketServer } from "./realtime/socket";

const app = createApp();
const server = http.createServer(app);
initSocketServer(server);

server.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`🚀 API listening on http://localhost:${env.port} [${env.nodeEnv}]`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());
