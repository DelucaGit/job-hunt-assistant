import { exec, spawn } from "node:child_process";

const port = process.env.PORT ?? "3000";
const appUrl = `http://localhost:${port}`;

function openInBrowser(url: string): void {
  const command =
    process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(command);
}

const server = spawn("npx", ["next", "dev", "--port", port], { shell: true, stdio: ["inherit", "pipe", "inherit"] });

let opened = false;
server.stdout.on("data", (chunk: Buffer) => {
  process.stdout.write(chunk);
  if (!opened && chunk.toString().includes("Ready")) {
    opened = true;
    openInBrowser(appUrl);
  }
});

server.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
