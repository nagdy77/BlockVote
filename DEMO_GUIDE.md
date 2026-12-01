# BlockVote University Demonstration Guide

## Demo objective

Show that the administrator controls registration, voters use their own wallets, Solidity accepts only one vote per registered address before the deadline, and live/final results come from blockchain storage.

Recommended main scenario: three registered voters produce a **2–1 win for Abdelrahman Elnagdy**. An optional second clean deployment demonstrates a **1–1 tie**.

## Safety rule

Hardhat accounts and their private keys are public development credentials. Use them only on `Hardhat Local`. Never send real funds to them, reuse them on a public network, show the private keys in report screenshots, or commit a personal key or seed phrase.

## Preparation

### Start a clean application

Close any old BlockVote terminal, then run from the project root:

```bash
npm run app
```

This single command starts Hardhat, deploys a fresh contract, registers both candidates, synchronizes its address/ABI with React, and starts the frontend at:

```text
http://127.0.0.1:5173
```

The new election is clean: zero registered voters, zero votes, and Registration status.

### Configure MetaMask

Add this custom network:

| Setting | Value |
| --- | --- |
| Network name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency symbol | ETH |

Import the corresponding private keys from the running Hardhat terminal into MetaMask. Do not copy them into project files.

| Demo role | Hardhat account | Address |
| --- | --- | --- |
| Administrator | `#0` | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
| Voter A | `#1` | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` |
| Voter B | `#2` | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` |
| Voter C | `#3` | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` |
| Unregistered outsider | `#4` | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` |

Before class, run in a second terminal:

```bash
npm run deployment:check
```

It should confirm chain 31337, both candidates, Registration status (`0`), and zero votes.

## Main demonstration script

### 1. Introduce the architecture

Say:

> React is only the interface. MetaMask selects and signs with a wallet. Ethers.js translates JavaScript calls into ABI-encoded contract calls. Solidity and blockchain storage enforce the election. There is no backend or database.

Open the Vote and Results tabs while disconnected. Explain that no mock vote total is shown.

### 2. Connect the administrator

1. Select MetaMask account `#0`.
2. Click **Connect MetaMask**.
3. Open **Admin**.
4. Point out **Administrator verified**.

Explain that the role comes from the contract's immutable `administrator()` value, not a frontend password.

### 3. Register voters

Register voter addresses `#1`, `#2`, and `#3` one at a time:

1. Paste an address into **Register a voter wallet**.
2. Click **Register voter**.
3. Show the MetaMask confirmation.
4. Explain the estimated gas fee: it pays for computation and blockchain storage; local ETH has no real value.
5. Confirm and show the pending state, transaction hash, success message, and increased registered-voter count.

This demonstrates `Voter`, `voters[address]`, `registerVoter`, access control, and `VoterRegistered`.

### 4. Demonstrate unauthorized access before starting

Switch MetaMask to account `#4` and open Admin. The registration forms are hidden behind **Administrator wallet required**.

Explain that hiding the form is usability only; `onlyAdministrator` is the real security control and rejects a direct non-admin call.

Return to account `#0`.

### 5. Start the election

1. In Admin, choose a duration such as 10 minutes.
2. Click **Start election** and approve in MetaMask.
3. Show the active state and countdown.
4. Point out that registration controls are permanently disabled.

Explain that the confirmed block's `block.timestamp` becomes `votingStartTime`, and the contract calculates `votingDeadline = block.timestamp + duration`.

### 6. Demonstrate an unregistered voter

1. Switch MetaMask to account `#4`.
2. Open Vote.
3. Show **Not registered** and the disabled ballot.

Explain that a direct call also reverts with `VoterNotRegistered`; the frontend is not the security boundary.

### 7. Cast successful votes

Use this main winner scenario:

| Wallet | Candidate |
| --- | --- |
| Voter A (`#1`) | Abdelrahman Elnagdy |
| Voter B (`#2`) | Abdelrahman Elnagdy |
| Voter C (`#3`) | Mina |

For each voter:

1. Switch MetaMask account.
2. Confirm the page changes to **Eligible to vote**.
3. Select the candidate.
4. Review the confirmation dialog.
5. Submit and approve the MetaMask transaction.
6. Show the transaction hash and **Vote recorded** state.
7. Open Results and show the live totals/percentages.

Explain that `msg.sender` identifies the voter, the one-time modifier checks registration and `hasVoted`, and `VoteCast` records the successful action in logs.

### 8. Demonstrate duplicate-vote rejection

After Voter A votes, remain on that account. Both candidate buttons show that voting is already complete and cannot submit a second transaction.

Say:

> This interface prevents the duplicate for clarity, but the Solidity modifier is the real protection. Even a direct call reverts with `VoterAlreadyVoted`, and the automated test confirms totalVotes remains unchanged.

To show the direct rejection in test output, run:

```bash
npm test -- --grep "rejects a second vote"
```

### 9. End local voting and show the result

Hardhat mines blocks on demand. Instead of waiting, run in a second terminal:

```bash
npm run demo:end
```

This local-only helper advances Hardhat time to the stored deadline and mines one block. It cannot run on another chain.

Within five seconds, Results changes to Final result and announces **Abdelrahman Elnagdy wins the election** with a 2–1 total.

Explain that the administrator did not publish or choose the result; `getResult()` derives it from immutable counts after the deadline.

### 10. Explain deadline rejection

Return to a registered wallet that has not voted in a separate clean scenario, or show the relevant test:

```bash
npm test -- --grep "exclusive deadline|later votes"
```

Explain that the contract rejects `block.timestamp >= votingDeadline`, including the exact deadline.

## Optional tie demonstration

1. Stop the application with `Ctrl+C`.
2. Run `npm run app` for a fresh contract.
3. Register only Voter A and Voter B.
4. Start the election.
5. Voter A votes for Abdelrahman Elnagdy.
6. Voter B votes for Mina.
7. Run `npm run demo:end`.
8. Results announces **The election ended in a tie**.

The automated suite also verifies a zero-vote tie.

## Concepts to explain during questions

### MetaMask

MetaMask is the wallet and transaction approval interface. It provides the selected account to the website and signs transactions locally; BlockVote never receives a private key.

### Transaction

A transaction is a signed request that can change blockchain state. Registration, election start, and voting are transactions. A transaction hash uniquely identifies the submitted transaction.

### Gas fee

Gas measures Ethereum computation and storage work. MetaMask estimates gas before approval. Hardhat accounts have free local test ETH, so no real money is used.

### ABI

The Application Binary Interface describes contract functions, inputs, outputs, events, and errors. Ethers.js uses the ABI to encode JavaScript calls and decode returned blockchain data.

### Blockchain storage

Mappings, counters, flags, and timestamps are stored in the contract's persistent state. On Hardhat Local they persist only while the node is running.

### Smart contract

A smart contract is code deployed at a blockchain address. Every network participant executes the same rules, so React cannot secretly change eligibility, counts, or the result.

## Honest limitations to state

- A vote is publicly associated with a wallet; this is not a secret-ballot protocol.
- The administrator controls which wallet addresses are eligible.
- A wallet address does not prove a unique human identity.
- Hardhat is a temporary local development blockchain whose state resets on restart.
- Development accounts and ETH have no real-world security or value.
- The project is suitable for coursework and demonstration, not a production public election without further auditing and privacy/identity design.

## Final pre-class checklist

- Run `npm install` and `npm run check`.
- Start a fresh `npm run app`.
- Run `npm run deployment:check`.
- Confirm MetaMask is on chain 31337.
- Confirm all demo accounts are imported and clearly named.
- Keep account addresses ready in a text note, but never display private keys.
- Close unrelated browser tabs and notifications.
- Practice the 2–1 winner flow once.
- Keep [CHEAT_SHEET.md](CHEAT_SHEET.md) open for instructor questions.
