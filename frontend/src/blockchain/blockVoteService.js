import {
  BrowserProvider,
  Contract,
  getAddress,
  isAddress,
  keccak256,
} from "ethers";
import {
  BLOCKVOTE_CONTRACT_ADDRESS,
  DEPLOYMENT_METADATA,
  SUPPORTED_NETWORK,
} from "../config/contract.js";
import { BLOCKVOTE_ABI } from "./blockVoteAbi.js";

export const CONTRACT_ELECTION_STATUS = Object.freeze({
  0: "pending",
  1: "active",
  2: "ended",
});

export class BlockVoteConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "BlockVoteConfigurationError";
  }
}

export class BlockVoteDeploymentError extends Error {
  constructor(message) {
    super(message);
    this.name = "BlockVoteDeploymentError";
  }
}

export function getInjectedEthereum() {
  return typeof window !== "undefined" ? window.ethereum : undefined;
}

export function hasInjectedWallet() {
  return Boolean(getInjectedEthereum());
}

export function formatAddress(address) {
  if (!address) return "Not connected";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function isSupportedChain(chainId) {
  return Number(chainId) === SUPPORTED_NETWORK.chainId;
}

export function requireContractAddress(address = BLOCKVOTE_CONTRACT_ADDRESS) {
  if (!address || !isAddress(address)) {
    throw new BlockVoteConfigurationError(
      "The frontend deployment manifest has no valid contract address. Run npm run deploy:local.",
    );
  }

  return getAddress(address);
}

export async function validateDeployment(provider) {
  const network = await provider.getNetwork();
  const activeChainId = Number(network.chainId);

  if (!isSupportedChain(activeChainId)) {
    throw new BlockVoteConfigurationError(
      `Switch MetaMask to ${SUPPORTED_NETWORK.name} (chain ID ${SUPPORTED_NETWORK.chainId}).`,
    );
  }

  if (Number(DEPLOYMENT_METADATA.chainId) !== activeChainId) {
    throw new BlockVoteDeploymentError(
      "The saved deployment belongs to a different network. Run npm run deploy:local.",
    );
  }

  const address = requireContractAddress();
  const code = await provider.getCode(address);

  if (code === "0x") {
    throw new BlockVoteDeploymentError(
      "No BlockVote contract exists at the saved address. The local blockchain was probably restarted; run npm run deploy:local or restart npm run app.",
    );
  }

  if (
    DEPLOYMENT_METADATA.bytecodeHash &&
    keccak256(code) !== DEPLOYMENT_METADATA.bytecodeHash
  ) {
    throw new BlockVoteDeploymentError(
      "The bytecode at the saved address does not match BlockVote. Redeploy with npm run deploy:local.",
    );
  }

  return address;
}

/**
 * Creates a wallet session. With requestAccounts=false it restores an already
 * authorized MetaMask session without opening a permission prompt.
 */
export async function createWalletSession({ requestAccounts = true } = {}) {
  const ethereum = getInjectedEthereum();
  if (!ethereum) {
    throw new BlockVoteConfigurationError(
      "MetaMask was not detected. Install the extension and reload BlockVote.",
    );
  }

  const provider = new BrowserProvider(ethereum, "any");
  const accounts = await provider.send(
    requestAccounts ? "eth_requestAccounts" : "eth_accounts",
    [],
  );

  if (accounts.length === 0) return null;

  const address = getAddress(accounts[0]);
  const signer = await provider.getSigner(address);
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);
  const isCorrectNetwork = isSupportedChain(chainId);
  let contract = null;
  let deploymentError = null;

  if (isCorrectNetwork) {
    try {
      const contractAddress = await validateDeployment(provider);
      contract = new Contract(contractAddress, BLOCKVOTE_ABI, signer);
    } catch (error) {
      deploymentError = error;
    }
  }

  return {
    provider,
    signer,
    contract,
    address,
    chainId,
    isCorrectNetwork,
    deploymentError,
  };
}

export async function switchToSupportedNetwork() {
  const ethereum = getInjectedEthereum();
  if (!ethereum) {
    throw new BlockVoteConfigurationError("MetaMask was not detected.");
  }

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SUPPORTED_NETWORK.chainIdHex }],
    });
  } catch (error) {
    if (error?.code !== 4902) throw error;

    await ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: SUPPORTED_NETWORK.chainIdHex,
          chainName: SUPPORTED_NETWORK.name,
          nativeCurrency: {
            name: SUPPORTED_NETWORK.currencySymbol,
            symbol: SUPPORTED_NETWORK.currencySymbol,
            decimals: 18,
          },
          rpcUrls: [SUPPORTED_NETWORK.rpcUrl],
        },
      ],
    });
  }
}

/**
 * Reads all state needed by the three dashboards and verifies the deployment
 * first, which detects stale addresses after a Hardhat restart.
 */
export async function readElectionSnapshot(contract, walletAddress) {
  await validateDeployment(contract.runner.provider);

  const [
    administrator,
    statusValue,
    candidates,
    totalVotes,
    registeredVoterCount,
    electionStarted,
    votingStartTime,
    votingDeadline,
    isVotingOpen,
  ] = await Promise.all([
    contract.administrator(),
    contract.getElectionStatus(),
    contract.getCandidates(),
    contract.totalVotes(),
    contract.registeredVoterCount(),
    contract.electionStarted(),
    contract.votingStartTime(),
    contract.votingDeadline(),
    contract.isVotingOpen(),
  ]);

  const voter = walletAddress
    ? await contract.voters(walletAddress)
    : { isRegistered: false, hasVoted: false, selectedCandidateId: 0n };
  const status = CONTRACT_ELECTION_STATUS[Number(statusValue)] ?? "pending";
  const result =
    status === "ended"
      ? await contract.getResult()
      : { isTie: false, winnerId: 0n, result: "" };
  const normalizedCandidates = candidates.map((candidate) => ({
    id: Number(candidate.id),
    name: candidate.name,
    voteCount: Number(candidate.voteCount),
  }));
  const normalizedTotal = Number(totalVotes);

  return {
    administrator,
    isAdministrator:
      Boolean(walletAddress) &&
      administrator.toLowerCase() === walletAddress.toLowerCase(),
    status,
    isVotingOpen,
    isLoaded: true,
    electionStarted,
    votingStartTime: Number(votingStartTime),
    votingDeadline: Number(votingDeadline),
    totalVotes: normalizedTotal,
    registeredVoterCount: Number(registeredVoterCount),
    candidates: normalizedCandidates.map((candidate) => ({
      ...candidate,
      percentage:
        normalizedTotal > 0
          ? (candidate.voteCount / normalizedTotal) * 100
          : 0,
    })),
    voter: {
      isRegistered: voter.isRegistered,
      hasVoted: voter.hasVoted,
      selectedCandidateId: Number(voter.selectedCandidateId),
    },
    result: {
      isAvailable: status === "ended",
      isTie: result.isTie,
      winnerId: Number(result.winnerId),
      label: result.result,
    },
  };
}

export function castVote(contract, candidateId) {
  return contract.vote(candidateId);
}

export function registerVoter(contract, voterAddress) {
  if (!isAddress(voterAddress)) {
    throw new Error("Enter a valid Ethereum wallet address.");
  }
  return contract.registerVoter(voterAddress);
}

export function startElection(contract, durationInSeconds) {
  if (!Number.isSafeInteger(durationInSeconds) || durationInSeconds <= 0) {
    throw new Error("Election duration must be greater than zero.");
  }
  return contract.startElection(durationInSeconds);
}

const contractErrorMessages = Object.freeze({
  Unauthorized: "Only the contract administrator can perform this action.",
  ZeroAddress: "The zero address cannot be registered as a voter.",
  VoterAlreadyRegistered: "This wallet is already registered to vote.",
  ElectionAlreadyStarted:
    "The election has already started. Registration and restart are disabled.",
  CandidateLimitReached: "The two required candidates are already registered.",
  InvalidCandidateName: "The candidate name or registration order is invalid.",
  CandidatesIncomplete:
    "Both required candidates must be registered before voting starts.",
  InvalidDuration: "Election duration must be greater than zero.",
  ElectionNotStarted: "The administrator has not started the election yet.",
  ElectionStillActive: "Final results are unavailable until the deadline.",
  ElectionEnded: "The voting deadline has passed.",
  VoterNotRegistered: "This wallet is not registered to vote.",
  VoterAlreadyVoted: "This wallet has already cast its vote.",
  InvalidCandidateId: "Select one of the two registered candidates.",
});

function findErrorData(error) {
  const candidates = [
    error?.data,
    error?.info?.error?.data,
    error?.error?.data,
    error?.cause?.data,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.startsWith("0x")) {
      return candidate;
    }
    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate.data === "string"
    ) {
      return candidate.data;
    }
  }

  return null;
}

export function normalizeWalletError(error, contract) {
  if (error?.code === 4001 || error?.code === "ACTION_REJECTED") {
    return {
      status: "rejected",
      title: "Request rejected",
      message: "No changes were made. You rejected the request in MetaMask.",
    };
  }

  if (
    error instanceof BlockVoteDeploymentError ||
    error instanceof BlockVoteConfigurationError
  ) {
    return {
      status: "failed",
      title:
        error instanceof BlockVoteDeploymentError
          ? "Deployment unavailable"
          : "Wallet configuration required",
      message: error.message,
    };
  }

  const data = findErrorData(error);
  if (data && contract) {
    try {
      const parsed = contract.interface.parseError(data);
      const message = contractErrorMessages[parsed?.name];
      if (message) {
        return {
          status: "failed",
          title: "Contract rejected the transaction",
          message,
        };
      }
    } catch {
      // Fall through to the provider's readable error below.
    }
  }

  const providerMessage =
    error?.shortMessage ??
    error?.reason ??
    error?.info?.error?.message ??
    error?.message ??
    "The transaction could not be completed.";
  const namedError = Object.entries(contractErrorMessages).find(([name]) =>
    providerMessage.includes(name),
  );

  return {
    status: "failed",
    title: "Transaction failed",
    message: namedError ? namedError[1] : providerMessage,
  };
}
