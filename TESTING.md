# BlockVote Testing

## Verification strategy

BlockVote uses three complementary levels of verification:

1. **Solidity tests** prove contract rules with isolated Hardhat fixtures and controlled timestamps.
2. **Deployment validation** compares the generated frontend manifest with the live local contract.
3. **Browser integration testing** drives the real React application through an injected EIP-1193 wallet backed by Hardhat JSON-RPC.

The browser harness is not a mock-results test: registrations, election start, vote, totals, deadline, and result are real contract calls and transactions. It uses a Hardhat snapshot so the demonstration deployment is clean again afterward.

## Final recorded results

Verification date: **December 1, 2026**

| Check | Command | Actual result |
| --- | --- | --- |
| Solidity compilation | `npm run compile` | Passed; no compiler errors |
| Contract and environment tests | `npm test` | **29 passing, 0 failing** |
| Production frontend build | `npm run frontend:build` | Passed; 182 modules transformed |
| Combined project check | `npm run check` | Passed |
| Deployment/manifest verification | `npm run deployment:check` | Passed on chain 31337 |
| Browser integration lifecycle | `npm run browser:smoke` | Passed in headless Microsoft Edge |
| Frontend availability | HTTP request to `127.0.0.1:5173` | HTTP 200 |
| Production dependency audit | `npm audit --omit=dev` | 0 vulnerabilities |
| Full development-tool audit | `npm audit` | 16 upstream advisories in Hardhat/Mocha dependencies |

Run the commands again before presenting if the code or installed dependencies change.

### Dependency audit interpretation

The production dependency graph reports **0 vulnerabilities**. The full audit reports **16 development-only advisories** (3 moderate and 13 high) inherited through the current Hardhat 3 toolbox, Mocha glob matching, and Hardhat's Zod 3 dependency. Hardhat was updated to the current compatible stable `3.24.0`; the official toolbox remains `4.0.0` and Mocha remains `12.0.3`.

`npm audit fix --dry-run` found no compatible remediation. The forced suggestion would downgrade Hardhat to the incompatible 2.x line and Mocha to 11.x, so it was deliberately not applied. These packages run only in the trusted local development/test environment and are not shipped in the Vite production bundle. Recheck upstream releases before any future public deployment.

## Solidity test coverage by behavior

### Deployment

- Deployer becomes the permanent administrator.
- Election starts empty in Registration status.
- Required candidate count and names are published.

### Candidate registration

- Administrator registers Abdelrahman Elnagdy as ID 1 and Mina as ID 2.
- `CandidateRegistered` data is correct.
- Non-admin registration is rejected.
- Wrong name/order and a third candidate are rejected.
- Invalid candidate reads are rejected.

### Voter registration

- Administrator registration creates the correct `Voter` struct.
- `registeredVoterCount` and `VoterRegistered` are correct.
- Non-admin, zero-address, and duplicate registrations are rejected.

### Election start

- Only the administrator can start the election.
- Both candidates and a positive duration are required.
- `votingDeadline - votingStartTime` equals the requested duration.
- `ElectionStarted` contains the stored timestamps.
- Restart and all registration changes after start are rejected.

### Voting and counting

- Voting before start is rejected.
- A successful vote updates the voter, candidate count, and `totalVotes`.
- `VoteCast` includes voter, candidate ID, and the transaction block timestamp.
- Unregistered wallets and duplicate votes are rejected.
- Candidate IDs 0 and 3 are rejected.

### Deadline

- A vote at `block.timestamp == votingDeadline` is rejected.
- A vote after the deadline is rejected.
- Status changes to Ended and `isVotingOpen()` becomes false.

### Results

- Results before start and while active are rejected.
- A 2–1 election announces Abdelrahman Elnagdy.
- A 2–0 election announces Mina.
- A 1–1 election reports a tie.
- A 0–0 election also reports a tie.

## Browser integration flow

`scripts/browser-smoke.js` verifies this sequence against the running application:

```text
Connect wallet
  -> verify administrator
  -> register voter
  -> start election
  -> switch to unregistered account and verify the gate
  -> switch to registered voter
  -> verify non-admin cannot access admin controls
  -> submit and mine a real vote
  -> verify duplicate-vote UI gate
  -> verify live count and turnout
  -> advance Hardhat timestamp beyond deadline
  -> verify final winner in the browser
```

It also fails on uncaught page errors, browser console errors, or enabled buttons without an accessible name. The final screenshot is written to `test-results/blockvote-final-results.png`; that directory is ignored by Git because it is generated evidence.

## Exact commands

Install dependencies once:

```bash
npm install
```

Run compile, all Solidity tests, and the production build:

```bash
npm run check
```

For live integration testing, keep the application running in one terminal:

```bash
npm run app
```

Then use another terminal:

```bash
npm run deployment:check
npm run browser:smoke
```

## Requirement traceability

| Requirement | Contract evidence | Test evidence |
| --- | --- | --- |
| Admin-controlled voters | `onlyAdministrator`, `registerVoter` | Authorized and unauthorized registration tests |
| Admin-controlled candidates | `onlyAdministrator`, `registerCandidate` | Correct order, unauthorized, invalid, and third-candidate tests |
| One vote per wallet | `onlyRegisteredVoterWhoHasNotVoted` | Successful vote followed by duplicate rejection |
| Registered wallets only | `voters[msg.sender].isRegistered` | Unregistered wallet rejection |
| Transparent counting | candidate counters and `totalVotes` | Per-candidate and aggregate assertions |
| Deadline | `block.timestamp >= votingDeadline` | Exact-deadline and after-deadline tests |
| Event | `VoteCast` | Event arguments matched to the mined block |
| Winner | `getResult` comparison | Candidate 1 and candidate 2 winner tests |
| Tie | equal-count branch | 1–1 and 0–0 tie tests |
| No restart/manipulation | `beforeElectionStarts`, no result setter | Restart and post-start registration tests |

## Manual MetaMask checks still required

Automated Edge testing uses a standards-compatible injected provider, not the user's installed MetaMask extension. Before the university demonstration, manually confirm:

- MetaMask can add/switch to Hardhat Local.
- The administrator and voter development accounts import correctly.
- Approval and rejection dialogs appear as expected.
- Account switching triggers the correct role and eligibility state.
- A successful transaction shows the same hash in MetaMask and BlockVote.

Follow [DEMO_GUIDE.md](DEMO_GUIDE.md). Never use the printed Hardhat keys outside the local development chain.

## Known limits of this test suite

- It is not a formal security audit or proof.
- It does not test public Ethereum network conditions, long reorganizations, or production RPC failures.
- It verifies functional accessibility checks but is not a full WCAG audit.
- Ballot privacy is intentionally not provided and therefore is not a tested property.
