# BlockVote Smart Contract

## Overview

`contracts/BlockVote.sol` stores and enforces one election with exactly two candidates. The deploying address becomes the immutable administrator. Candidate and voter registration happen before the election starts; registered wallets may then cast one vote before an exclusive timestamp deadline. Results are calculated from stored counts after the deadline.

The contract uses Solidity `0.8.31`, which includes checked arithmetic by default.

## Assignment requirement map

| Academic requirement | Actual implementation |
| --- | --- |
| Voter registration | `registerVoter(address)` writes a `Voter` into `voters` and increments `registeredVoterCount` |
| Candidate registration | `registerCandidate(string)` creates IDs 1 and 2 with the required names |
| One vote per address | `onlyRegisteredVoterWhoHasNotVoted` checks `hasVoted`; `vote` permanently sets it to `true` |
| Vote counting | `vote` increments the chosen `Candidate.voteCount` and `totalVotes` |
| Structs | `Voter` and `Candidate` model the two main records |
| Mappings | `voters[address]` and `candidates[id]` store records on-chain |
| One-time voting modifier | `onlyRegisteredVoterWhoHasNotVoted` rejects unregistered and already-used wallets |
| `VoteCast` event | Emitted after every successful vote with voter, candidate ID, and timestamp |
| Deadline with `block.timestamp` | `startElection` calculates `votingDeadline`; `vote` requires `block.timestamp < votingDeadline` |
| Winner and tie | `getResult` compares both stored vote counts after the deadline |

## Structs

### `Voter`

| Field | Meaning |
| --- | --- |
| `isRegistered` | Whether the administrator marked the wallet as eligible |
| `hasVoted` | Whether that wallet has already used its one ballot |
| `selectedCandidateId` | `0` before voting, otherwise `1` or `2` |

The selected candidate is public blockchain data. This design provides transparency, not ballot secrecy.

### `Candidate`

| Field | Meaning |
| --- | --- |
| `id` | Deterministic one-based candidate identifier |
| `name` | Required candidate name |
| `voteCount` | Number of successful votes received |

## Enum

`ElectionStatus` has three values:

- `Registration` (`0`): candidates and voters may be registered.
- `Active` (`1`): voting is open.
- `Ended` (`2`): the timestamp deadline has arrived.

The Active-to-Ended transition is calculated from time; it does not require an administrator transaction.

## Mappings

### `mapping(address => Voter) public voters`

Associates each Ethereum address with exactly one voter record. Solidity gives unknown addresses a default record with all fields false/zero. The public getter accepts an address and returns its three fields.

### `mapping(uint256 => Candidate) public candidates`

Associates candidate IDs `1` and `2` with their public data and counts. `getCandidate` adds ID validation, while `getCandidates` returns both records as an array.

## Constants and state variables

| Name | Purpose |
| --- | --- |
| `REQUIRED_CANDIDATE_COUNT` | Fixes the election at two candidates |
| `FIRST_CANDIDATE_NAME` | Requires candidate 1 to be Abdelrahman Elnagdy |
| `SECOND_CANDIDATE_NAME` | Requires candidate 2 to be Mina |
| `administrator` | Immutable deployer address |
| `registeredVoterCount` | Number of eligible addresses |
| `candidateCount` | Number of registered candidates |
| `totalVotes` | Successful votes across both candidates |
| `electionStarted` | Permanent flag preventing restart and later registration |
| `votingStartTime` | Timestamp of the start transaction's block |
| `votingDeadline` | First timestamp at which a vote is too late |

Public state variables automatically receive Solidity getter functions in the ABI.

## Modifiers

### `onlyAdministrator`

Compares `msg.sender` with the immutable administrator. Any other address receives `Unauthorized(caller)`.

### `beforeElectionStarts`

Rejects an action when `electionStarted` is already true. It protects candidate registration, voter registration, and election start, making the transition irreversible.

### `onlyRegisteredVoterWhoHasNotVoted`

Loads `voters[msg.sender]` from storage and performs two checks:

1. unregistered wallets revert with `VoterNotRegistered`;
2. wallets whose `hasVoted` flag is true revert with `VoterAlreadyVoted`.

This is the assignment's one-time voting modifier. The `vote` function adds the separate election-time and candidate-ID checks.

## Events

| Event | When emitted | Important data |
| --- | --- | --- |
| `VoterRegistered` | After a voter is registered | Indexed voter address |
| `CandidateRegistered` | After a required candidate is registered | Indexed ID and name |
| `ElectionStarted` | When the one-time election begins | Start time and deadline |
| `VoteCast` | After a valid vote updates storage | Indexed voter, indexed candidate ID, and block timestamp |

Indexed fields are searchable in blockchain logs. Events are useful for interfaces and audit trails, but the mappings and counters remain the authoritative state.

## Custom errors

| Error | Rejected condition |
| --- | --- |
| `Unauthorized` | Non-admin administrative call |
| `ZeroAddress` | Attempt to register `0x000...000` |
| `VoterAlreadyRegistered` | Duplicate voter registration |
| `ElectionAlreadyStarted` | Restart or registration after start |
| `CandidateLimitReached` | Attempt to register a third candidate |
| `InvalidCandidateName` | Wrong name or registration order |
| `CandidatesIncomplete` | Start requested before both candidates exist |
| `InvalidDuration` | Zero-second duration |
| `ElectionNotStarted` | Vote/result action requires a started election |
| `ElectionStillActive` | Final result requested before deadline |
| `ElectionEnded` | Vote submitted at or after deadline |
| `VoterNotRegistered` | Ineligible wallet tries to vote |
| `VoterAlreadyVoted` | Wallet tries to vote twice |
| `InvalidCandidateId` | Candidate ID is not 1 or 2 |

## Functions

### `constructor()`

Stores `msg.sender` as `administrator`. Because the variable is immutable and there is no transfer function, administrator identity cannot change.

### `registerVoter(address voterAddress)`

Administrator-only and registration-only. It rejects the zero address and duplicates, writes a new `Voter`, increments `registeredVoterCount`, and emits `VoterRegistered`.

### `registerCandidate(string name)`

Administrator-only and registration-only. It enforces the two-candidate limit, exact names, and exact order. It creates the next `Candidate`, advances `candidateCount`, and emits `CandidateRegistered`.

### `startElection(uint256 durationInSeconds)`

Administrator-only and callable once. It requires both candidates and a nonzero duration, then stores:

```solidity
votingStartTime = block.timestamp;
votingDeadline = block.timestamp + durationInSeconds;
```

It permanently closes registration and emits `ElectionStarted`.

### `vote(uint256 candidateId)`

Requires a registered caller who has not voted, a started election, `block.timestamp < votingDeadline`, and candidate ID 1 or 2. It then:

1. sets `hasVoted` to true;
2. stores the selected candidate ID;
3. increments that candidate's count;
4. increments `totalVotes`; and
5. emits `VoteCast`.

There are no external calls, and all failed validations revert the entire transaction.

### `getCandidate(uint256 candidateId)`

Validates the ID and returns one `Candidate` struct.

### `getCandidates()`

Builds and returns an in-memory array of all registered candidates in ID order. The loop uses a safe `unchecked` increment because its upper bound is the fixed candidate count.

### `getElectionStatus()`

Returns Registration before start, Active while the current block timestamp is before the deadline, and Ended at or after the deadline.

### `isVotingOpen()`

Convenience view returning true only when `getElectionStatus()` is Active.

### `getResult()`

Rejects calls before start or before the deadline. It compares candidate 1 and candidate 2:

- equal counts return `(true, 0, "Tie")`;
- otherwise it returns `(false, winner.id, winner.name)`.

There is no stored result setter. A privileged user cannot replace the outcome.

### `_stringsEqual(string left, string right)`

Private pure helper that compares `keccak256` hashes of the two byte strings. It is used only to enforce the two required candidate names.

## Security review summary

- Access control is enforced by contract modifiers, not by hidden frontend controls.
- Duplicate registration and duplicate voting are rejected.
- Registration and election start are permanently closed after the first start.
- Votes at the exact deadline are rejected because the deadline is exclusive.
- Invalid candidate IDs cannot modify a counter.
- Vote totals and result logic have no administrator setter.
- Solidity checked arithmetic protects counters and deadline addition from overflow.
- The vote path has no external call and therefore no practical reentrancy surface.
- The contract intentionally does not provide vote privacy, identity proof, deletion, pause, or election reset.
