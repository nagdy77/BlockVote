# BlockVote Architecture

## System goal

BlockVote is a client-side decentralized application for one university election. The blockchain contract is the source of truth for eligibility, ballots, totals, timing, and the result. The project intentionally has no traditional backend server and no database.

## System diagram

```text
┌──────────────────────────────── React + Vite ────────────────────────────────┐
│ Vote dashboard       Results dashboard       Administrator dashboard         │
│        └──────────── useBlockVote application state ─────────────┘           │
│                           │                                                   │
│                    Ethers.js service layer                                   │
└───────────────────────────┼───────────────────────────────────────────────────┘
                            │ EIP-1193 requests
                            ▼
                     MetaMask extension
               account selection + user approval
                            │ signed JSON-RPC transaction
                            ▼
               Hardhat Local — chain ID 31337
                            │
                            ▼
                    BlockVote.sol contract
            voters mapping │ candidates mapping │ timestamps
```

There is no API server between React and the blockchain. Reads use an Ethers.js contract connected to MetaMask's provider. Writes are signed by the selected MetaMask account and sent directly to Hardhat Local.

## Component responsibilities

| Layer | Responsibility |
| --- | --- |
| Solidity contract | Enforces administrator permissions, registration, one vote per wallet, candidate validity, deadline, vote counts, and result calculation |
| Hardhat | Provides the local blockchain, funded development accounts, compilation, deployment, timestamp controls, and tests |
| Deployment scripts | Deploy the contract, register both candidates, and generate the frontend address/ABI manifest |
| MetaMask | Holds the selected development account and asks the user to approve transactions |
| Ethers.js service | Validates the deployment, reads contract state, submits transactions, and translates errors |
| `useBlockVote` | Coordinates wallet state, contract snapshots, events, polling, and transaction status |
| React dashboards | Present voter, result, and administrator workflows without owning authoritative election state |

## Write transaction flow

```text
User presses Confirm vote
        │
        ▼
React prevents a concurrent submission
        │
        ▼
Ethers.js calls BlockVote.vote(candidateId)
        │
        ▼
MetaMask shows account, gas estimate, and transaction approval
        │ user approves
        ▼
Hardhat mines the transaction
        │
        ├─ contract validates registration, duplicate status, deadline, and ID
        ├─ voter.hasVoted = true
        ├─ candidate.voteCount += 1
        ├─ totalVotes += 1
        └─ emits VoteCast
        │
        ▼
Frontend waits for the receipt, refreshes all state, and shows the hash
```

The same write flow is used for voter registration and election start. Solidity remains authoritative even if someone bypasses the interface and calls the contract directly.

## Read and live-update flow

```text
MetaMask account/network change ─┐
Contract event ──────────────────┼─> readElectionSnapshot()
Five-second polling fallback ────┘            │
                                              ├─ administrator()
                                              ├─ voters(address)
                                              ├─ getCandidates()
                                              ├─ totals and timestamps
                                              └─ getResult() after deadline
                                                       │
                                                       ▼
                                               React state + dashboards
```

Polling keeps the deadline and totals fresh when another wallet changes the contract. Events provide a faster refresh for `VoterRegistered`, `ElectionStarted`, and `VoteCast`.

## Deployment and ABI synchronization

```text
npm run app
    │
    ├─ start/validate Hardhat Local
    ├─ compile/deploy BlockVote
    ├─ register Abdelrahman Elnagdy and Mina
    ├─ read compiled artifact ABI + deployed bytecode
    ├─ write frontend/src/blockchain/deployment.json
    └─ start Vite
```

The generated manifest contains public data only: chain ID, contract address, administrator, deployment transaction, candidate metadata, ABI, and deployed-bytecode hash. The frontend compares the live code and hash with this manifest. If Hardhat restarts or the address becomes stale, the application reports a deployment error instead of displaying old values.

## Contract data model

```text
administrator: address immutable

voters[address] ──> Voter
                    ├─ isRegistered
                    ├─ hasVoted
                    └─ selectedCandidateId

candidates[id] ──> Candidate
                    ├─ id
                    ├─ name
                    └─ voteCount

registeredVoterCount
candidateCount
totalVotes
electionStarted
votingStartTime
votingDeadline
```

Candidate IDs are deterministic: `1` is Abdelrahman Elnagdy and `2` is Mina.

## Election state machine

```text
REGISTRATION
  - administrator registers candidates and voters
  - voting is rejected
        │
        │ startElection(durationInSeconds), once
        ▼
ACTIVE
  - registration is permanently closed
  - registered wallets may vote once
  - valid while block.timestamp < votingDeadline
        │
        │ block.timestamp >= votingDeadline
        ▼
ENDED
  - voting is rejected
  - getResult derives winner or tie from stored counts
  - there is no restart or result-editing function
```

## Trust and security boundaries

- The administrator controls eligibility and election start, but cannot vote for another wallet, edit counts, restart the election, or set the result.
- Voters control their MetaMask accounts. The contract identifies a voter by `msg.sender`.
- React is not trusted for enforcement. Every important restriction is repeated and enforced in Solidity.
- The voting path makes no external calls, so there is no reentrancy entry point.
- State is updated before `VoteCast` is emitted.
- Custom errors make rejected actions explicit while using less gas than long revert strings.
- Development accounts are intentionally public and must never receive real assets.

## Deliberate limitations

- **Votes are not secret.** `voters(address).selectedCandidateId`, transaction input data, and events can reveal a wallet's choice.
- **Eligibility is centralized.** The administrator decides which addresses may vote.
- **One wallet is not one human.** The contract cannot independently prove real-world identity.
- **The local chain is temporary.** Hardhat state disappears when the node stops.
- **This is not a production election system.** It has not undergone a professional audit, privacy protocol design, identity integration, or public-network deployment review.
