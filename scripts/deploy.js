import { network } from "hardhat";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const artifactPath = path.join(
  projectRoot,
  "artifacts",
  "contracts",
  "BlockVote.sol",
  "BlockVote.json",
);
const frontendDeploymentPath = path.join(
  projectRoot,
  "frontend",
  "src",
  "blockchain",
  "deployment.json",
);

async function main() {
  const { ethers, networkName } = await network.create();
  const [deployer] = await ethers.getSigners();
  const chainId = await ethers.provider.send("eth_chainId", []);
  const balance = await ethers.provider.getBalance(deployer.address);

  // The deployer becomes the immutable administrator in the constructor.
  const blockVote = await ethers.deployContract("BlockVote");
  await blockVote.waitForDeployment();
  const deploymentTransaction = blockVote.deploymentTransaction();
  const deploymentReceipt = await deploymentTransaction.wait();

  // Candidate registration remains an explicit administrator action. The
  // election is deliberately left in its registration phase for voter setup.
  await (
    await blockVote.registerCandidate("Abdelrahman Elnagdy")
  ).wait();
  await (await blockVote.registerCandidate("Mina")).wait();

  const contractAddress = await blockVote.getAddress();
  const contractCode = await ethers.provider.getCode(contractAddress);
  const artifact = JSON.parse(await readFile(artifactPath, "utf8"));

  if (networkName === "localhost") {
    const deployment = {
      contractName: "BlockVote",
      networkName,
      chainId: Number(BigInt(chainId)),
      address: contractAddress,
      administrator: deployer.address,
      deploymentBlock: deploymentReceipt.blockNumber,
      deploymentTransaction: deploymentReceipt.hash,
      bytecodeHash: ethers.keccak256(contractCode),
      candidates: [
        { id: 1, name: "Abdelrahman Elnagdy" },
        { id: 2, name: "Mina" },
      ],
      abi: artifact.abi,
      generatedAt: new Date().toISOString(),
    };

    await writeFile(
      frontendDeploymentPath,
      `${JSON.stringify(deployment, null, 2)}\n`,
      "utf8",
    );
    console.log(`Frontend deployment synchronized: ${frontendDeploymentPath}`);
  } else {
    console.log(
      "Frontend deployment was not synchronized because this deployment is ephemeral.",
    );
  }

  console.log("BlockVote deployment complete");
  console.log(`Network: ${networkName}`);
  console.log(`Chain ID: ${BigInt(chainId).toString()}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Balance: ${ethers.formatEther(balance)} ETH`);
  console.log(`Contract: ${contractAddress}`);
  console.log("Candidates: Abdelrahman Elnagdy (1), Mina (2)");
  console.log("Status: registration open; election not started");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
