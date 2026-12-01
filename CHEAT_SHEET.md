# BlockVote Cheat Sheet

## The project in one sentence

BlockVote is a React decentralized application where an administrator registers eligible wallet addresses, each registered wallet can vote once for Abdelrahman Elnagdy or Mina before a Solidity-enforced deadline, and everyone can verify the result on the local blockchain.

## Five-part mental model

1. **React** displays the interface.
2. **Ethers.js** converts JavaScript actions into contract calls.
3. **MetaMask** selects the wallet and signs transactions.
4. **Hardhat Local** acts as the development blockchain.
5. **BlockVote.sol** owns and enforces the election state.

There is no backend and no database. If React says something that disagrees with Solidity, Solidity wins.

## Election lifecycle

```text
Deploy contract
  -> deployer becomes administrator
  -> register Abdelrahman Elnagdy and Mina
  -> administrator registers voter addresses
  -> administrator starts election once
  -> each registered address may vote once
  -> block.timestamp reaches deadline
  -> getResult returns winner or tie
```

## Essential Solidity pieces

| Piece | What it does |
| --- | --- |
| `Voter` struct | Stores registered, voted, and selected-candidate state |
| `Candidate` struct | Stores ID, name, and vote count |
| `voters` mapping | Finds voter state by wallet address |
| `candidates` mapping | Finds candidate data by numeric ID |
| `onlyAdministrator` | Protects registration and election start |
| `onlyRegisteredVoterWhoHasNotVoted` | Enforces eligibility and one vote |
| `VoteCast` | Logs a successful vote |
| `block.timestamp` | Supplies start time and enforces the deadline |
| `totalVotes` | Counts every successful ballot |
| `getResult()` | Compares both candidate counts after voting closes |

## Key values to remember

- Chain ID: `31337`
- RPC URL: `http://127.0.0.1:8545`
- Frontend: `http://127.0.0.1:5173`
- Candidate 1: Abdelrahman Elnagdy
- Candidate 2: Mina
- Administrator: contract deployer / Hardhat account `#0`
- Start everything: `npm run app`
- Verify everything: `npm run check`
- Finish local demo time: `npm run demo:end`

## Vocabulary

- **Smart contract:** Program deployed to a blockchain address and executed under shared rules.
- **Wallet:** Tool that manages an account and signs actions; MetaMask is the wallet here.
- **Address:** Public identifier of an Ethereum account.
- **Private key:** Secret used to sign; never sent to React or committed.
- **Transaction:** Signed request that changes blockchain state.
- **Call:** Read-only request that does not change state or require gas from the user.
- **Gas:** Measurement of computation and storage work.
- **ABI:** Machine-readable description of contract functions, events, outputs, and errors.
- **Mapping:** Key/value storage structure in Solidity.
- **Struct:** Custom group of related fields.
- **Modifier:** Reusable checks wrapped around a function.
- **Event:** Log emitted by a successful transaction.
- **`msg.sender`:** Address that called the contract function.
- **`block.timestamp`:** Timestamp supplied by the block containing the transaction.
- **Revert:** Cancels a failed transaction and rolls back all state changes.

## 25 expected instructor questions

### 1. What problem does BlockVote solve?

It creates a transparent election where eligibility, one-vote enforcement, totals, deadline, and results are verified by a smart contract rather than a private database.

### 2. Why use blockchain instead of a normal database?

Blockchain makes the rules and totals publicly verifiable and prevents one server operator from silently editing stored votes. It does not automatically provide privacy or identity proof.

### 3. Where is the backend?

There is no traditional backend. React communicates through MetaMask and Ethers.js directly with the deployed contract.

### 4. Who is the administrator?

The wallet that deploys the contract. The constructor stores `msg.sender` in an immutable `administrator` variable.

### 5. How are candidates registered?

The administrator calls `registerCandidate`. The contract requires Abdelrahman Elnagdy first and Mina second and rejects a third candidate.

### 6. How are voters registered?

Before voting starts, the administrator calls `registerVoter(address)`. The contract rejects zero addresses, duplicates, and non-admin callers.

### 7. What is a struct, and where is it used?

A struct groups related values. `Voter` groups eligibility and ballot state; `Candidate` groups ID, name, and count.

### 8. What is a mapping, and where is it used?

A mapping is key/value blockchain storage. `voters[address]` finds a voter by wallet, and `candidates[id]` finds a candidate by ID.

### 9. How is one vote per wallet enforced?

The modifier checks `voters[msg.sender].hasVoted`. A successful vote sets it permanently to true before counts are incremented.

### 10. Can someone bypass React and vote twice directly?

No. React is only a convenience layer; the Solidity modifier rejects the second direct contract call with `VoterAlreadyVoted`.

### 11. How does the contract know who is voting?

Ethereum supplies `msg.sender`, the address that signed and submitted the transaction.

### 12. How is the deadline implemented?

At start, the contract saves `votingDeadline = block.timestamp + duration`. A vote reverts when `block.timestamp >= votingDeadline`.

### 13. Why is the deadline described as exclusive?

Voting is allowed only while the timestamp is strictly less than the deadline. A transaction exactly at the deadline is already too late.

### 14. What is `VoteCast` used for?

It records a searchable log containing the voter address, candidate ID, and block timestamp after a successful vote.

### 15. How are votes counted?

The contract increments the selected candidate's `voteCount` and the aggregate `totalVotes` in the same successful transaction.

### 16. How is the winner calculated?

After the deadline, `getResult()` compares candidate 1 and candidate 2 counts and returns the larger candidate's ID and name.

### 17. How is a tie detected?

If both vote counts are equal, `getResult()` returns `isTie = true`, winner ID `0`, and the text `Tie`.

### 18. Can the administrator change the result or restart voting?

No. There is no result setter or reset function, and `beforeElectionStarts` prevents a second start or registration changes after start.

### 19. What does MetaMask do?

It exposes the selected account, asks the user to approve transactions, signs locally, and sends the signed transaction to Hardhat. The app never receives the private key.

### 20. What is a transaction hash?

It is the unique identifier of a submitted blockchain transaction. BlockVote displays it so the action can be traced and verified.

### 21. What are gas fees?

Gas measures the computation and storage required by a transaction. MetaMask estimates it. Hardhat uses valueless local test ETH, so the classroom demo costs no real money.

### 22. What is the ABI?

The ABI describes the contract's callable functions, inputs, outputs, events, and custom errors. Ethers.js uses it to encode and decode data.

### 23. What security controls are present?

Immutable administrator identity, admin-only modifiers, registration closure, duplicate/zero-address checks, one-vote enforcement, candidate validation, timestamp checks, checked arithmetic, and no external calls in voting.

### 24. Are votes private?

No. The public voter mapping stores `selectedCandidateId`, transaction input data is public, and `VoteCast` links a voter address to a candidate. Transparency is provided, but ballot secrecy is not.

### 25. What would be needed for a real production election?

A professional audit, privacy-preserving voting, robust identity/eligibility verification, governance and recovery design, public-testnet/mainnet deployment planning, operational monitoring, and legal/accessibility review.

## Good defense statements

- “The frontend does not enforce security; it reflects rules enforced by Solidity.”
- “One wallet is not automatically one person, so identity is an explicit limitation.”
- “Events help observe history, while mappings and counters store current authoritative state.”
- “The result is derived, not entered by the administrator.”
- “This coursework prioritizes transparent mechanics; it does not claim secret-ballot privacy.”
