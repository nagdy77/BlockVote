# BlockVote Report Screenshots

## Capture standards

- Use a clean 1440×900 or larger browser window at 100% zoom.
- Keep the dark emerald BlockVote design visible; avoid cropping important context.
- Use only Hardhat Local and development accounts.
- Never show a private key, seed phrase, browser password, or unrelated personal tab.
- Keep wallet addresses and transaction hashes visible when they are the evidence being discussed.
- Use consistent file names such as `01-system-overview.png`.
- Add a one-sentence caption under every image in the university report.

## Required screenshot checklist

| File name | What to capture | What it proves | Suggested caption |
| --- | --- | --- | --- |
| `01-project-structure.png` | IDE explorer with contracts, scripts, tests, frontend, and six documentation files | Organized full-stack project | “BlockVote separates Solidity, automated tests, deployment scripts, React components, and documentation.” |
| `02-solidity-requirements.png` | `BlockVote.sol` showing `Voter`, `Candidate`, both mappings, one-time modifier, `VoteCast`, and deadline code; use two images if text becomes unreadable | Explicit academic Solidity constructs | “The contract models voters/candidates, stores them in mappings, emits VoteCast, and enforces one vote before the timestamp deadline.” |
| `03-tests-passing.png` | Terminal after `npm run check`, cropped so no Hardhat private keys appear | 29 tests and successful production build | “All 29 contract/environment tests pass and the production frontend builds successfully.” |
| `04-metamask-network.png` | MetaMask Hardhat Local network details without secret information | Correct wallet/network setup | “MetaMask connects BlockVote to the local Hardhat network on chain ID 31337.” |
| `05-admin-registration.png` | Administrator dashboard with verified badge, voter registration form, and clean counts | Admin-only functionality | “The immutable deployer registers eligible wallet addresses before voting begins.” |
| `06-registration-transaction.png` | MetaMask registration confirmation or BlockVote pending/success notification with hash | Real transaction workflow | “Voter registration is a signed blockchain transaction with a traceable hash and gas estimate.” |
| `07-active-voter-dashboard.png` | Registered voter, active countdown, and two candidate cards | Eligibility, candidates, and deadline | “A registered wallet may select one of the two contract-defined candidates while the deadline is active.” |
| `08-vote-confirmation.png` | Vote confirmation modal before approval | Irreversible-action UX | “BlockVote asks the voter to review the candidate before requesting a MetaMask signature.” |
| `09-vote-success.png` | Vote recorded status and successful transaction hash | Successful vote and one-vote state | “The confirmed vote updates blockchain state and permanently marks the wallet as having voted.” |
| `10-live-results.png` | Results with live counts, percentages, total votes, and turnout | Transparent vote counting | “Live totals are read from public candidate counters and totalVotes in the smart contract.” |
| `11-rejection-states.png` | A collage or separate images for unregistered voter, non-admin Admin tab, and already-voted wallet | Unauthorized and duplicate prevention | “The interface reflects contract-enforced eligibility, administrator access, and duplicate-vote restrictions.” |
| `12-final-winner.png` | Ended election and winner announcement | Deadline and winner logic | “After block.timestamp reaches the deadline, getResult derives the winning candidate from final counts.” |
| `13-final-tie.png` | Optional fresh 1–1 election showing tie | Tie detection | “Equal candidate totals produce the contract’s explicit tie result.” |
| `14-deployment-check.png` | `npm run deployment:check` output only | Address/ABI deployment synchronization | “The frontend manifest matches the live chain, bytecode, administrator, and candidates.” |

## Capturing the Solidity requirement image

The following items must be readable in the report:

- `struct Voter`
- `struct Candidate`
- `mapping(address => Voter) public voters`
- `mapping(uint256 => Candidate) public candidates`
- `modifier onlyRegisteredVoterWhoHasNotVoted`
- `event VoteCast`
- `votingDeadline = block.timestamp + durationInSeconds`
- `if (block.timestamp >= votingDeadline)`

If one editor screenshot makes the code too small, split it into `02a-data-model.png` and `02b-voting-rule.png`.

## Generating the automated final-results image

With `npm run app` active, run:

```bash
npm run browser:smoke
```

The test writes:

```text
test-results/blockvote-final-results.png
```

This generated image shows a real contract-backed final result. The folder is ignored by Git, so copy the chosen image into the university report or a deliberate report-assets folder if it must be submitted.

## Recommended report order

1. Project structure and architecture.
2. Solidity requirements.
3. MetaMask/local network configuration.
4. Administrator registration and election start.
5. Eligible voting and transaction confirmation.
6. Live results and rejection states.
7. Final winner and tie.
8. Automated tests and deployment verification.

## Final privacy review before submission

- Search every screenshot for private keys or seed words.
- Crop the Hardhat account list from startup terminal images.
- Ensure only local test addresses appear.
- Remove unrelated notifications, bookmarks, email addresses, and account names.
- Verify that any visible transaction hash belongs only to the disposable local chain.
