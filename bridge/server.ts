import express from "express";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import * as pty from "node-pty";

const WS_PORT   = parseInt(process.env.WS_PORT  ?? "3001", 10);
const CLI_CMD   = process.env.CLI_CMD            ?? "verboo";
const CLI_ARGS  = (process.env.CLI_ARGS ?? "").split(" ").filter(Boolean);
const CLI_CWD   = process.env.CLI_CWD            ?? process.env.HOME ?? process.cwd();

const app    = express();
const server = http.createServer(app);
const wss    = new WebSocketServer({ server });

app.get("/healthz", (_req, res) => res.json({ ok: true, cli: CLI_CMD }));

wss.on("connection", (ws: WebSocket) => {
  console.log(`[bridge] client connected → spawning ${CLI_CMD}`);

  const shell = pty.spawn(CLI_CMD, CLI_ARGS, {
    name: "xterm-256color",
    cols: 220,
    rows: 50,
    cwd: CLI_CWD,
    env: { ...process.env, TERM: "xterm-256color" } as NodeJS.ProcessEnv,
  });

  shell.onData((data: string) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "output", text: data }));
    }
  });

  shell.onExit(({ exitCode }) => {
    console.log(`[bridge] process exited (${exitCode})`);
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "exit", code: exitCode }));
      ws.close();
    }
  });

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "input" && typeof msg.text === "string") {
        shell.write(msg.text);
      } else if (msg.type === "resize") {
        shell.resize(msg.cols ?? 220, msg.rows ?? 50);
      }
    } catch { /* noop */ }
  });

  ws.on("close", () => {
    console.log("[bridge] client disconnected → killing process");
    shell.kill();
  });
});

server.listen(WS_PORT, () => {
  console.log(`[bridge] ws://localhost:${WS_PORT}  →  ${CLI_CMD}`);
});
