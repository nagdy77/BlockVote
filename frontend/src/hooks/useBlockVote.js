import { useCallback, useEffect, useRef, useState } from "react";
import {
  castVote,
  createWalletSession,
  getInjectedEthereum,
  normalizeWalletError,
  readElectionSnapshot,
  registerVoter as registerVoterTransaction,
  startElection as startElectionTransaction,
  switchToSupportedNetwork,
} from "../blockchain/blockVoteService.js";
import { SUPPORTED_NETWORK } from "../config/contract.js";
import {
  CANDIDATE_PROFILES,
  EMPTY_ELECTION_STATE,
  EMPTY_VOTER_STATE,
  EMPTY_WALLET_STATE,
} from "../constants.js";

function mergeCandidateProfiles(candidates) {
  return CANDIDATE_PROFILES.map((profile) => ({
    ...profile,
    ...(candidates.find((candidate) => candidate.id === profile.id) ?? {}),
  }));
}

export function useBlockVote() {
  const [wallet, setWallet] = useState(EMPTY_WALLET_STATE);
  const [voter, setVoter] = useState(EMPTY_VOTER_STATE);
  const [election, setElection] = useState(EMPTY_ELECTION_STATE);
  const [isAdministrator, setIsAdministrator] = useState(false);
  const [transaction, setTransaction] = useState(null);
  const sessionRef = useRef(null);
  const transactionPendingRef = useRef(false);
  const lastRefreshErrorRef = useRef("");

  const resetContractState = useCallback(() => {
    setVoter(EMPTY_VOTER_STATE);
    setElection(EMPTY_ELECTION_STATE);
    setIsAdministrator(false);
  }, []);

  const disconnectState = useCallback(() => {
    sessionRef.current = null;
    setWallet(EMPTY_WALLET_STATE);
    resetContractState();
  }, [resetContractState]);

  const refreshWithSession = useCallback(
    async (session = sessionRef.current, { silent = false } = {}) => {
      if (!session?.contract || !session.address) return false;

      try {
        const snapshot = await readElectionSnapshot(
          session.contract,
          session.address,
        );
        setElection({
          ...snapshot,
          candidates: mergeCandidateProfiles(snapshot.candidates),
        });
        setVoter(snapshot.voter);
        setIsAdministrator(snapshot.isAdministrator);
        lastRefreshErrorRef.current = "";
        return true;
      } catch (error) {
        resetContractState();
        const normalized = normalizeWalletError(error, session.contract);
        if (!silent || lastRefreshErrorRef.current !== normalized.message) {
          setTransaction(normalized);
        }
        lastRefreshErrorRef.current = normalized.message;
        return false;
      }
    },
    [resetContractState],
  );

  const applyWalletSession = useCallback(
    async (session, { announce = false } = {}) => {
      if (!session) {
        disconnectState();
        return null;
      }

      sessionRef.current = session;
      setWallet({
        status: "connected",
        address: session.address,
        chainId: session.chainId,
        networkName: session.isCorrectNetwork
          ? SUPPORTED_NETWORK.name
          : `Chain ID ${session.chainId}`,
        isCorrectNetwork: session.isCorrectNetwork,
      });

      if (!session.isCorrectNetwork) {
        resetContractState();
        if (announce) {
          setTransaction({
            status: "failed",
            title: "Incorrect network",
            message: `Switch MetaMask to ${SUPPORTED_NETWORK.name} (chain ID ${SUPPORTED_NETWORK.chainId}).`,
          });
        }
        return session;
      }

      if (session.deploymentError || !session.contract) {
        resetContractState();
        setTransaction(
          normalizeWalletError(
            session.deploymentError ?? new Error("Contract unavailable."),
          ),
        );
        return session;
      }

      await refreshWithSession(session);
      if (announce) {
        setTransaction({
          status: "success",
          title: "Wallet connected",
          message: `BlockVote is connected to ${session.address}.`,
        });
      }
      return session;
    },
    [disconnectState, refreshWithSession, resetContractState],
  );

  const hydrateWallet = useCallback(
    async ({ requestAccounts = false, announce = false } = {}) => {
      if (requestAccounts) {
        setWallet((current) => ({ ...current, status: "connecting" }));
      }

      try {
        const session = await createWalletSession({ requestAccounts });
        return await applyWalletSession(session, { announce });
      } catch (error) {
        if (requestAccounts) disconnectState();
        setTransaction(normalizeWalletError(error, sessionRef.current?.contract));
        return null;
      }
    },
    [applyWalletSession, disconnectState],
  );

  const connectWallet = useCallback(
    () => hydrateWallet({ requestAccounts: true, announce: true }),
    [hydrateWallet],
  );

  const switchNetwork = useCallback(async () => {
    try {
      await switchToSupportedNetwork();
      await hydrateWallet({ requestAccounts: false, announce: true });
    } catch (error) {
      setTransaction(normalizeWalletError(error, sessionRef.current?.contract));
    }
  }, [hydrateWallet]);

  const executeTransaction = useCallback(
    async ({ pendingTitle, pendingMessage, successTitle, successMessage, submit }) => {
      if (transactionPendingRef.current) return false;

      const session = sessionRef.current;
      if (!session?.contract) {
        setTransaction({
          status: "failed",
          title: "Wallet not ready",
          message: "Connect MetaMask to the deployed BlockVote contract first.",
        });
        return false;
      }

      transactionPendingRef.current = true;
      setTransaction({
        status: "pending",
        title: pendingTitle,
        message: pendingMessage,
      });

      let transactionHash = "";
      try {
        const response = await submit(session.contract);
        transactionHash = response.hash;
        setTransaction({
          status: "pending",
          title: pendingTitle,
          message: "Transaction submitted. Waiting for blockchain confirmation...",
          hash: transactionHash,
        });

        const receipt = await response.wait();
        if (receipt.status !== 1) {
          throw new Error("The transaction was mined but did not succeed.");
        }

        await refreshWithSession(session, { silent: true });
        setTransaction({
          status: "success",
          title: successTitle,
          message: successMessage,
          hash: transactionHash,
        });
        return true;
      } catch (error) {
        setTransaction({
          ...normalizeWalletError(error, session.contract),
          hash: transactionHash || error?.transactionHash,
        });
        return false;
      } finally {
        transactionPendingRef.current = false;
      }
    },
    [refreshWithSession],
  );

  const submitVote = useCallback(
    (candidateId) =>
      executeTransaction({
        pendingTitle: "Confirm vote in MetaMask",
        pendingMessage: "Review the candidate and transaction details in MetaMask.",
        successTitle: "Vote confirmed",
        successMessage: "Your vote is recorded on-chain and the live totals are updated.",
        submit: (contract) => castVote(contract, candidateId),
      }),
    [executeTransaction],
  );

  const registerVoter = useCallback(
    (address) =>
      executeTransaction({
        pendingTitle: "Confirm voter registration",
        pendingMessage: "MetaMask is waiting for the administrator's approval.",
        successTitle: "Voter registered",
        successMessage: `${address} is now eligible to vote.`,
        submit: (contract) => registerVoterTransaction(contract, address),
      }),
    [executeTransaction],
  );

  const startElection = useCallback(
    (durationInSeconds) =>
      executeTransaction({
        pendingTitle: "Confirm election start",
        pendingMessage: "Starting the election permanently closes registration.",
        successTitle: "Election started",
        successMessage: "Voting is active and the on-chain countdown has begun.",
        submit: (contract) =>
          startElectionTransaction(contract, durationInSeconds),
      }),
    [executeTransaction],
  );

  useEffect(() => {
    const ethereum = getInjectedEthereum();
    if (!ethereum?.on) return undefined;

    hydrateWallet({ requestAccounts: false });

    const handleAccountsChanged = () => {
      hydrateWallet({ requestAccounts: false, announce: true });
    };
    const handleChainChanged = () => {
      hydrateWallet({ requestAccounts: false, announce: true });
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [hydrateWallet]);

  useEffect(() => {
    const contract = sessionRef.current?.contract;
    if (!contract) return undefined;

    const refreshFromEvent = () => {
      refreshWithSession(sessionRef.current, { silent: true });
    };
    const eventNames = ["VoteCast", "VoterRegistered", "ElectionStarted"];

    for (const eventName of eventNames) {
      contract.on(eventName, refreshFromEvent);
    }

    return () => {
      for (const eventName of eventNames) {
        contract.off(eventName, refreshFromEvent);
      }
    };
  }, [wallet.address, wallet.chainId, refreshWithSession]);

  useEffect(() => {
    if (!wallet.isCorrectNetwork || !sessionRef.current?.contract) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      refreshWithSession(sessionRef.current, { silent: true });
    }, 5_000);
    return () => window.clearInterval(interval);
  }, [wallet.isCorrectNetwork, refreshWithSession]);

  return {
    wallet,
    voter,
    election,
    isAdministrator,
    transaction,
    isTransactionPending: transaction?.status === "pending",
    connectWallet,
    switchNetwork,
    refresh: () => refreshWithSession(sessionRef.current),
    submitVote,
    registerVoter,
    startElection,
    dismissTransaction: () => {
      if (!transactionPendingRef.current) setTransaction(null);
    },
  };
}
