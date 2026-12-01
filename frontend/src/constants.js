export const CANDIDATE_PROFILES = Object.freeze([
  {
    id: 1,
    name: "Abdelrahman Elnagdy",
    initials: "AE",
    imageUrl: "",
    accent: "emerald",
    description: "Candidate for the BlockVote university election.",
  },
  {
    id: 2,
    name: "Mina",
    initials: "M",
    imageUrl: "",
    accent: "teal",
    description: "Candidate for the BlockVote university election.",
  },
]);

export const NAVIGATION_ITEMS = Object.freeze([
  { id: "vote", label: "Vote" },
  { id: "results", label: "Results" },
  { id: "admin", label: "Admin" },
]);

export const EMPTY_ELECTION_STATE = Object.freeze({
  isLoaded: false,
  status: "pending",
  isVotingOpen: false,
  electionStarted: false,
  votingStartTime: null,
  votingDeadline: null,
  totalVotes: null,
  registeredVoterCount: null,
  candidates: CANDIDATE_PROFILES.map((candidate) => ({
    ...candidate,
    voteCount: null,
    percentage: null,
  })),
  result: {
    isAvailable: false,
    isTie: false,
    winnerId: 0,
    label: "",
  },
});

export const EMPTY_WALLET_STATE = Object.freeze({
  status: "disconnected",
  address: "",
  chainId: null,
  networkName: "Not connected",
  isCorrectNetwork: false,
});

export const EMPTY_VOTER_STATE = Object.freeze({
  isRegistered: null,
  hasVoted: null,
  selectedCandidateId: 0,
});
