import { CandidateCard } from "./CandidateCard.jsx";
import { Countdown } from "./Countdown.jsx";
import { AlertIcon, InfoIcon, ShieldIcon } from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";
import { WalletSummary } from "./WalletSummary.jsx";

function getElectionCopy(status) {
  if (status === "active") {
    return {
      eyebrow: "Ballot is open",
      title: "Cast your vote with confidence.",
      description:
        "Your wallet signs one transparent on-chain transaction. Once confirmed, your selection cannot be changed.",
    };
  }
  if (status === "ended") {
    return {
      eyebrow: "Ballot closed",
      title: "Voting has ended.",
      description:
        "The deadline is enforced by the smart contract. Open Results to review the verified outcome.",
    };
  }
  return {
    eyebrow: "Registration phase",
    title: "A verifiable election, built on-chain.",
    description:
      "Connect your wallet to verify eligibility. Voting becomes available after the administrator starts the election.",
  };
}

function getVotingAvailability(wallet, voter, election, transactionStatus) {
  if (transactionStatus === "pending") {
    return { disabled: true, label: "Transaction pending" };
  }
  if (wallet.status !== "connected") {
    return { disabled: true, label: "Connect to vote" };
  }
  if (!wallet.isCorrectNetwork) {
    return { disabled: true, label: "Switch network" };
  }
  if (voter.isRegistered === null || !election.isLoaded) {
    return { disabled: true, label: "Verifying status" };
  }
  if (!voter.isRegistered) {
    return { disabled: true, label: "Not registered" };
  }
  if (voter.hasVoted) {
    return { disabled: true, label: "Already voted" };
  }
  if (election.status === "pending") {
    return { disabled: true, label: "Election pending" };
  }
  if (election.status === "ended") {
    return { disabled: true, label: "Election ended" };
  }
  return { disabled: false, label: "Select candidate" };
}

export function VoteDashboard({
  wallet,
  voter,
  election,
  transactionStatus,
  selectedCandidateId,
  onSelectCandidate,
  onConnect,
  onSwitchNetwork,
  onCopy,
  onOpenResults,
}) {
  const copy = getElectionCopy(election.status);
  const availability = getVotingAvailability(
    wallet,
    voter,
    election,
    transactionStatus,
  );

  return (
    <div className="space-y-8 animate-page-in">
      <section className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <div className="relative overflow-hidden rounded-[1.75rem] border border-white/[0.07] bg-[#0a1511] p-6 sm:p-8 lg:p-10">
          <div className="hero-grid absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative z-10 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge
                label={
                  election.status === "active"
                    ? "Active election"
                    : election.status === "ended"
                      ? "Election ended"
                      : "Election pending"
                }
                variant={election.status}
                showDot
              />
              <span className="text-sm font-semibold text-slate-500">
                {copy.eyebrow}
              </span>
            </div>
            <h1 className="mt-7 max-w-2xl text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.04]">
              {copy.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
              {copy.description}
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-slate-500">
              <span className="inline-flex items-center gap-2">
                <ShieldIcon className="h-4 w-4 text-emerald-400" />
                One wallet, one vote
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldIcon className="h-4 w-4 text-emerald-400" />
                Publicly verifiable
              </span>
            </div>
          </div>
        </div>

        <Countdown
          deadline={election.votingDeadline}
          isActive={election.status === "active"}
        />
      </section>

      {!election.isLoaded ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.055] p-4 text-sm leading-6 text-emerald-100/80">
          <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <p>
            <strong className="text-emerald-200">Connect your wallet.</strong>{" "}
            MetaMask is required to verify eligibility and load live election data from the deployed contract.
          </p>
        </div>
      ) : null}

      {wallet.status === "connected" && !wallet.isCorrectNetwork ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-400/20 bg-rose-400/[0.07] p-4 text-sm leading-6 text-rose-100">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>
              <strong>Incorrect network.</strong> Switch MetaMask to Hardhat Local
              (chain ID 31337) to read election data or submit a vote.
            </p>
            <button
              type="button"
              onClick={onSwitchNetwork}
              className="focus-ring min-h-10 shrink-0 rounded-lg bg-rose-200 px-4 font-bold text-rose-950 transition hover:bg-white"
            >
              Switch network
            </button>
          </div>
        </div>
      ) : null}

      <WalletSummary
        wallet={wallet}
        voter={voter}
        onConnect={onConnect}
        onCopy={onCopy}
      />

      <section aria-labelledby="candidate-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker">Official ballot</p>
            <h2
              id="candidate-heading"
              className="mt-2 text-2xl font-black tracking-[-0.035em] text-white sm:text-3xl"
            >
              Choose one candidate
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-slate-500">
            Candidate IDs and names are fixed by the deployed smart contract.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {election.candidates.map((candidate) => (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              disabled={availability.disabled}
              disabledReason={availability.label}
              isSelected={selectedCandidateId === candidate.id}
              hasVotedForCandidate={
                voter.hasVoted && voter.selectedCandidateId === candidate.id
              }
              onSelect={onSelectCandidate}
            />
          ))}
        </div>
      </section>

      {election.status === "ended" ? (
        <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-violet-400/15 bg-violet-400/[0.055] p-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-bold text-violet-200">The ballot is final</p>
            <p className="mt-1 text-sm leading-6 text-slate-400">
              Review the verified totals and winner returned by the contract.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenResults}
            className="focus-ring min-h-11 rounded-xl bg-violet-300 px-5 text-sm font-extrabold text-violet-950 transition hover:bg-violet-200"
          >
            View final results
          </button>
        </section>
      ) : null}
    </div>
  );
}
