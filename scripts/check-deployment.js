import { JsonRpcProvider, Contract, getAddress, keccak256 } from "ethers";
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

async function main() {
  const deployment = JSON.parse(await readFile(deploymentPath, "utf8"));
  const provider = new JsonRpcProvider("http://127.0.0.1:8545");
  const network = await provider.getNetwork();

  if (Number(network.chainId) !== deployment.chainId) {
    throw new Error(
      `Deployment expects chain ${deployment.chainId}, but RPC returned ${network.chainId}.`,
    );
  }

  const address = getAddress(deployment.address);
  const code = await provider.getCode(address);
  if (code === "0x") {
    throw new Error(
      `No contract exists at ${address}. The Hardhat node was probably restarted; run npm run deploy:local.`,
    );
  }
  if (deployment.bytecodeHash && keccak256(code) !== deployment.bytecodeHash) {
    throw new Error(
      `The bytecode at ${address} does not match the generated deployment manifest.`,
    );
  }

  const contract = new Contract(address, deployment.abi, provider);
  const [administrator, candidates, status, totalVotes] = await Promise.all([
    contract.administrator(),
    contract.getCandidates(),
    contract.getElectionStatus(),
    contract.totalVotes(),
  ]);

  if (
    deployment.administrator &&
    getAddress(administrator) !== getAddress(deployment.administrator)
  ) {
    throw new Error(
      `Administrator mismatch: expected ${deployment.administrator}, received ${administrator}.`,
    );
  }

  if (candidates.length !== 2) {
    throw new Error(`Expected 2 candidates, received ${candidates.length}.`);
  }
  const candidateNames = candidates.map((candidate) => candidate.name);
  if (
    Number(candidates[0].id) !== 1 ||
    Number(candidates[1].id) !== 2 ||
    candidateNames[0] !== "Abdelrahman Elnagdy" ||
    candidateNames[1] !== "Mina"
  ) {
    throw new Error(`Unexpected candidates: ${candidateNames.join(", ")}.`);
  }

  console.log("Deployment verification passed");
  console.log(`Chain ID: ${network.chainId}`);
  console.log(`Contract: ${address}`);
  console.log(`Administrator: ${administrator}`);
  console.log(`Candidates: ${candidateNames.join(", ")}`);
  console.log(`Status: ${status}`);
  console.log(`Total votes: ${totalVotes}`);
}

main().catch((error) => {
  console.error(`Deployment verification failed: ${error.message}`);
  process.exitCode = 1;
});
