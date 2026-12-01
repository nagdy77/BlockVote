import { Contract, JsonRpcProvider } from "ethers";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const deploymentPath = path.join(
  projectRoot,
  "frontend",
  "src",
  "blockchain",
  "deployment.json",
);

export async function endLocalElection() {
  const deployment = JSON.parse(await readFile(deploymentPath, "utf8"));
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const network = await provider.getNetwork();

  if (Number(network.chainId) !== 31337) {
    throw new Error("The demo helper can run only on Hardhat Local (chain 31337).");
  }

  const contract = new Contract(deployment.address, deployment.abi, provider);
  if (!(await contract.electionStarted())) {
    throw new Error("Start the election in the Admin dashboard first.");
  }

  const deadline = Number(await contract.votingDeadline());
  const latestBlock = await provider.getBlock("latest");
  const secondsToDeadline = Math.max(0, deadline - latestBlock.timestamp);

  if (secondsToDeadline > 0) {
    await provider.send("evm_increaseTime", [secondsToDeadline]);
  }
  await provider.send("evm_mine", []);

  const status = Number(await contract.getElectionStatus());
  if (status !== 2) {
    throw new Error("The election did not enter its ended state.");
  }

  console.log("Hardhat time advanced to the BlockVote deadline.");
  console.log(`Deadline: ${deadline}`);
  console.log("Election status: ended");
  console.log("Return to the browser; live state refreshes within five seconds.");

  return { deadline, status };
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  endLocalElection().catch((error) => {
    console.error(`Could not end the local demo election: ${error.message}`);
    process.exitCode = 1;
  });
}
