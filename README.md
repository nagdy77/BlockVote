# BlockVote

BlockVote is a decentralized university voting application built for a Blockchain & Applications course. An administrator registers eligible wallet addresses, each registered wallet can vote once, and the Solidity contract publishes transparent counts and a winner or tie after a timestamp deadline.

The election has exactly two candidates:

- **Candidate 1:** Abdelrahman Elnagdy
- **Candidate 2:** Mina

The browser communicates directly with the smart contract through MetaMask and Ethers.js. There is no traditional backend and no database.

## Core requirements implemented

- Administrator-controlled voter and candidate registration.
- `Voter` and `Candidate` structs stored in public mappings.
- One vote per registered wallet through a dedicated modifier.
- `VoteCast` event for every accepted ballot.
- Deadline enforcement using `block.timestamp`.
- Public candidate counts, total votes, registered-voter count, and election status.
- Winner announcement and tie detection after the deadline.
- MetaMask connection, account/network changes, and Hardhat network switching.
- Real pending, confirmed, rejected, and failed transaction feedback with hashes.
- Live React voter, results, and administrator dashboards.

## Architecture

```text
React + Vite + Tailwind CSS
            │
         Ethers.js
            │
         MetaMask
            │
   BlockVote smart contract
            │
 Hardhat Local, chain ID 31337
```

Read [ARCHITECTURE.md](ARCHITECTURE.md) for data-flow and state diagrams and [SMART_CONTRACT.md](SMART_CONTRACT.md) for every Solidity construct and function.

## Technology stack

- Solidity 0.8.31
- Hardhat 3
- React 19 and Vite 8
- Tailwind CSS 4
- Ethers.js 6
- MetaMask
- JavaScript ES modules

## Prerequisites

- Node.js 22.13 or newer; Node 24 is recommended
- npm 11.3 or newer
- Git
- MetaMask for the manual wallet demonstration
- Microsoft Edge in its standard Windows location for the automated browser smoke test

Check the environment:

```bash
node --version
npm --version
git --version
```

## Installation

From the repository root:

```bash
npm install
```

Dependencies are pinned in `package-lock.json`. No private key or external RPC credential is required for the local project.

## Start the complete application

Run one command:

```bash
npm run app
```

It performs the complete local startup sequence:

1. starts or validates Hardhat Local at `http://127.0.0.1:8545`;
2. deploys `BlockVote` with Hardhat account `#0` as administrator;
3. registers Abdelrahman Elnagdy and Mina;
4. writes the live contract address, ABI, chain ID, and bytecode hash to the frontend deployment manifest; and
5. starts React at `http://127.0.0.1:5173`.

Press `Ctrl+C` to stop the stack. The Hardhat blockchain is temporary; restarting `npm run app` creates and synchronizes a clean deployment.

## MetaMask configuration

| Setting | Value |
| --- | --- |
| Network name | Hardhat Local |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency symbol | ETH |

The Hardhat terminal prints funded development accounts. Account `#0` is the administrator; later accounts can be registered as voters. These accounts are public test credentials—never use them for real assets or on a public network.

Follow [DEMO_GUIDE.md](DEMO_GUIDE.md) for exact wallet import, account switching, voting, rejection, deadline, winner, and tie steps.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run app` | Start chain, deploy/sync contract, and start React |
| `npm run compile` | Compile Solidity |
| `npm test` | Run all Hardhat tests |
| `npm run check` | Compile, run tests, and build the frontend |
| `npm run chain` | Start only Hardhat Local |
| `npm run deploy:local` | Deploy to a running local node and regenerate the frontend manifest |
| `npm run deployment:check` | Validate chain, code hash, administrator, candidates, status, and totals |
| `npm run frontend` | Start only Vite |
| `npm run frontend:build` | Create the production frontend bundle |
| `npm run browser:smoke` | Run the real-RPC Edge election lifecycle test |
| `npm run demo:end` | Advance a started local election to its stored deadline |

## Project structure

```text
contracts/              Solidity smart contract
scripts/                Deployment, startup, validation, demo, and browser scripts
test/                   Hardhat contract/environment tests
frontend/               React, Tailwind, Ethers.js, and generated deployment manifest
README.md               Installation and startup
ARCHITECTURE.md          System and data-flow diagrams
SMART_CONTRACT.md        Solidity reference and requirement map
TESTING.md               Test cases and actual results
DEMO_GUIDE.md            Step-by-step university demonstration
CHEAT_SHEET.md           Beginner explanation and 25 instructor questions
SCREENSHOTS.md           University report screenshot checklist
```

Generated `artifacts`, cache, production bundles, dependencies, environment files, logs, and browser-test images are ignored by Git.

## Verification

The final verification recorded:

- **29 passing** Hardhat tests.
- Successful production frontend build.
- Successful live deployment/manifest validation.
- Successful browser lifecycle through registration, account changes, voting, live totals, deadline, and winner.
- Zero production dependency vulnerabilities.

See [TESTING.md](TESTING.md) for the test matrix, exact commands, and the remaining manual MetaMask checks.

## Security and limitations

- Solidity—not the interface—enforces administrator access, eligibility, one vote, candidate IDs, deadline, and result calculation.
- The frontend verifies the deployed bytecode hash to detect a stale address after a Hardhat restart.
- No private key is stored in source code or Vite configuration.
- Votes are transparent, not secret: wallet choices can be read from public blockchain data.
- The administrator controls voter eligibility.
- One wallet address does not prove one real human.
- Hardhat is a temporary local development blockchain, not a production network.
- This coursework has not received a professional security audit.
- Production dependencies currently audit clean; known advisories are confined to the local Hardhat/Mocha development toolchain and are documented in `TESTING.md`.

## Submission documents

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [SMART_CONTRACT.md](SMART_CONTRACT.md)
- [TESTING.md](TESTING.md)
- [DEMO_GUIDE.md](DEMO_GUIDE.md)
- [CHEAT_SHEET.md](CHEAT_SHEET.md)
- [SCREENSHOTS.md](SCREENSHOTS.md)

The project is local-only and has not been published.
