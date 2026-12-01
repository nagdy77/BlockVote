import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const hardhatCli = path.join(
  projectRoot,
  "node_modules",
  "hardhat",
  "dist",
  "src",
  "cli.js",
);
const viteCli = path.join(
  projectRoot,
  "frontend",
  "node_modules",
  "vite",
  "bin",
  "vite.js",
);
const rpcUrl = "http://127.0.0.1:8545";
const managedChildren = new Set();
let shuttingDown = false;

function spawnNode(args, options = {}) {
  const child = spawn(process.execPath, args, {
    cwd: options.cwd ?? projectRoot,
    env: process.env,
    stdio: "inherit",
    windowsHide: true,
  });

  if (options.managed !== false) {
    managedChildren.add(child);
    child.once("exit", () => managedChildren.delete(child));
  }

  return child;
}

function waitForExit(child, label) {
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `${label} exited with ${signal ? `signal ${signal}` : `code ${code}`}.`,
          ),
        );
      }
    });
  });
}

async function readChainId() {
  try {
    const response = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_chainId",
        params: [],
      }),
    });
    const payload = await response.json();
    return payload.result ? Number(BigInt(payload.result)) : null;
  } catch {
    return null;
  }
}

async function waitForRpc(timeoutMilliseconds = 30_000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMilliseconds) {
    const chainId = await readChainId();
    if (chainId !== null) return chainId;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Hardhat RPC did not become ready at ${rpcUrl}.`);
}

function stopChildren() {
  for (const child of managedChildren) {
    if (!child.killed) child.kill("SIGTERM");
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  stopChildren();
  setTimeout(() => process.exit(exitCode), 250).unref();
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => shutdown(0));
}

async function main() {
  let chainId = await readChainId();
  let nodeProcess = null;

  if (chainId === null) {
    console.log("Starting Hardhat local network...");
    nodeProcess = spawnNode([
      hardhatCli,
      "node",
      "--network",
      "hardhatMainnet",
    ]);
    chainId = await waitForRpc();
  } else {
    console.log(`Reusing the running JSON-RPC node at ${rpcUrl}.`);
  }

  if (chainId !== 31337) {
    throw new Error(`Expected chain ID 31337, received ${chainId}.`);
  }

  console.log("Deploying BlockVote and synchronizing the frontend...");
  const deployProcess = spawnNode([
    hardhatCli,
    "run",
    "scripts/deploy.js",
    "--network",
    "localhost",
  ]);
  await waitForExit(deployProcess, "Deployment");

  console.log("Starting the BlockVote frontend at http://127.0.0.1:5173/ ...");
  const frontendProcess = spawnNode([viteCli], {
    cwd: path.join(projectRoot, "frontend"),
  });

  if (nodeProcess) {
    nodeProcess.once("exit", (code) => {
      if (!shuttingDown) {
        console.error(`Hardhat node stopped unexpectedly with code ${code}.`);
        shutdown(1);
      }
    });
  }

  frontendProcess.once("exit", (code) => {
    if (!shuttingDown) shutdown(code ?? 1);
  });
}

main().catch((error) => {
  console.error(`BlockVote startup failed: ${error.message}`);
  shutdown(1);
});
