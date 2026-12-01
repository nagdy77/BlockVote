import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { endLocalElection } from "./end-election.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const rpcUrl = "http://127.0.0.1:8545";
const appUrl = "http://127.0.0.1:5173";
const edgeCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
];

async function rpc(method, params = []) {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  const payload = await response.json();
  if (payload.error) {
    const error = new Error(payload.error.message);
    error.code = payload.error.code;
    error.data = payload.error.data;
    throw error;
  }
  return payload.result;
}

async function main() {
  const edgePath = edgeCandidates.find((candidate) => existsSync(candidate));
  if (!edgePath) {
    throw new Error("Microsoft Edge is not installed in a supported location.");
  }

  const accounts = await rpc("eth_accounts");
  if (accounts.length < 3) {
    throw new Error("The Hardhat node did not expose enough funded accounts.");
  }
  const snapshotId = await rpc("evm_snapshot");

  const browser = await chromium.launch({
    executablePath: edgePath,
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "dark",
  });
  const page = await context.newPage();
  const browserErrors = [];

  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  await page.exposeFunction("__blockVoteRpc", rpc);
  await page.addInitScript((initialAccount) => {
    const listeners = new Map();
    let selectedAccount = initialAccount;
    let authorized = false;

    function emit(eventName, value) {
      for (const listener of listeners.get(eventName) ?? []) listener(value);
    }

    const provider = {
      isMetaMask: true,
      async request({ method, params = [] }) {
        if (method === "eth_accounts") {
          return authorized ? [selectedAccount] : [];
        }
        if (method === "eth_requestAccounts") {
          authorized = true;
          return [selectedAccount];
        }
        if (method === "wallet_switchEthereumChain") return null;
        if (method === "wallet_addEthereumChain") return null;
        return window.__blockVoteRpc(method, params);
      },
      on(eventName, listener) {
        const eventListeners = listeners.get(eventName) ?? new Set();
        eventListeners.add(listener);
        listeners.set(eventName, eventListeners);
        return provider;
      },
      removeListener(eventName, listener) {
        listeners.get(eventName)?.delete(listener);
        return provider;
      },
      setAccount(address) {
        authorized = true;
        selectedAccount = address;
        emit("accountsChanged", [address]);
      },
    };

    window.ethereum = provider;
    window.__blockVoteTestProvider = provider;
  }, accounts[0]);

  try {
    await page.goto(appUrl, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Connect MetaMask" }).click();
    await page.getByText("Wallet connected", { exact: true }).waitFor();

    await page.getByRole("button", { name: "Admin", exact: true }).click();
    await page.getByText("Administrator verified", { exact: true }).waitFor();

    await page.locator("#voter-address").fill(accounts[1]);
    await page.getByRole("button", { name: "Register voter" }).click();
    await page.getByText("Voter registered", { exact: true }).waitFor();

    await page.locator("#election-duration").fill("1");
    await page.locator("#duration-unit").selectOption("hours");
    await page.getByRole("button", { name: "Start election" }).click();
    await page.getByText("Election started", { exact: true }).waitFor();

    await page.evaluate(
      (address) => window.__blockVoteTestProvider.setAccount(address),
      accounts[2],
    );
    await page.getByRole("button", { name: "Vote", exact: true }).click();
    await page.getByText("Not registered", { exact: true }).first().waitFor();

    await page.evaluate(
      (address) => window.__blockVoteTestProvider.setAccount(address),
      accounts[1],
    );
    await page.getByRole("button", { name: "Vote", exact: true }).click();
    await page.getByText("Eligible to vote", { exact: true }).waitFor();

    await page.getByRole("button", { name: "Admin", exact: true }).click();
    await page.getByText("Administrator wallet required", { exact: true }).waitFor();

    await page.getByRole("button", { name: "Vote", exact: true }).click();
    await page
      .getByRole("button", { name: "Select candidate", exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: "Confirm vote" }).click();
    await page.getByText("Vote confirmed", { exact: true }).waitFor();
    await page.getByText("Vote recorded", { exact: true }).first().waitFor();
    const recordedButton = page.getByRole("button", {
      name: "Vote recorded",
      exact: true,
    });
    if (!(await recordedButton.isDisabled())) {
      throw new Error("The ballot remained enabled after a confirmed vote.");
    }

    await page.getByRole("button", { name: "Results", exact: true }).click();
    await page.getByText("1 verified votes", { exact: true }).waitFor();

    await endLocalElection();
    await page.getByText("Final result", { exact: true }).waitFor({
      timeout: 10_000,
    });
    await page
      .getByText("Abdelrahman Elnagdy wins the election.", { exact: true })
      .waitFor();

    const blankButtons = await page.locator("button").evaluateAll((buttons) =>
      buttons.filter(
        (button) =>
          !button.disabled &&
          !(button.textContent ?? "").trim() &&
          !button.getAttribute("aria-label"),
      ).length,
    );
    if (blankButtons > 0) {
      throw new Error(`${blankButtons} enabled buttons have no accessible name.`);
    }

    const screenshotPath = path.join(
      projectRoot,
      "test-results",
      "blockvote-final-results.png",
    );
    await mkdir(path.dirname(screenshotPath), { recursive: true });
    await page.screenshot({ path: screenshotPath, fullPage: true });

    if (browserErrors.length > 0) {
      throw new Error(`Browser errors:\n${browserErrors.join("\n")}`);
    }

    console.log("Browser integration smoke test passed");
    console.log(`Administrator: ${accounts[0]}`);
    console.log(`Registered voter: ${accounts[1]}`);
    console.log(
      "Verified flow: connect -> register -> start -> unregistered gate -> account switch -> admin gate -> vote -> duplicate UI gate -> live results -> deadline -> winner",
    );
    console.log(`Screenshot: ${screenshotPath}`);
  } catch (error) {
    const screenshotPath = path.join(
      projectRoot,
      "test-results",
      "blockvote-browser-failure.png",
    );
    await mkdir(path.dirname(screenshotPath), { recursive: true });
    await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => {});
    const bodyText = await page.locator("body").innerText().catch(() => "");
    if (browserErrors.length > 0) {
      console.error(`Browser errors:\n${browserErrors.join("\n")}`);
    }
    if (bodyText) console.error(`Visible page text:\n${bodyText}`);
    console.error(`Failure screenshot: ${screenshotPath}`);
    throw error;
  } finally {
    await browser.close();
    await rpc("evm_revert", [snapshotId]);
  }
}

main().catch((error) => {
  console.error(`Browser integration smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
