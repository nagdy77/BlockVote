import { ChartIcon, CheckIcon, ShieldIcon, UsersIcon } from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

function MetricCard({ label, value, detail, icon: Icon }) {
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-black tracking-[-0.04em] text-white">
            {value}
          </p>
          <p className="mt-2 text-sm text-slate-600">{detail}</p>
        </div>
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/[0.08] text-emerald-400">
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </article>
  );
}

function CandidateResult({ candidate, isWinner, isTie, isLoaded }) {
  const percentage = isLoaded ? candidate.percentage ?? 0 : null;
  const width = percentage === null ? 0 : Math.min(100, percentage);

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-black/15 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-xl border border-emerald-300/15 bg-emerald-400/[0.07] font-mono text-sm font-black text-emerald-300">
            {candidate.initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-extrabold text-white">{candidate.name}</h3>
              {isWinner ? (
                <StatusBadge label="Winner" variant="success" showDot />
              ) : null}
              {isTie ? <StatusBadge label="Tied" variant="pending" /> : null}
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Candidate ID {candidate.id}
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-2xl font-black text-white">
            {isLoaded ? candidate.voteCount.toLocaleString() : "—"}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {percentage === null ? "Awaiting data" : `${percentage.toFixed(1)}%`}
          </p>
        </div>
      </div>

      <div
        className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/[0.055]"
        role="progressbar"
        aria-label={`${candidate.name} vote percentage`}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={percentage ?? 0}
        aria-valuetext={percentage === null ? "Awaiting verified data" : `${percentage.toFixed(1)} percent`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${
            candidate.accent === "teal" ? "bg-teal-400" : "bg-emerald-400"
          }`}
          style={{ width: `${width}%` }}
        />
      </div>
    </article>
  );
}

export function ResultsDashboard({ election }) {
  const isLoaded = election.isLoaded;
  const totalVotes = isLoaded ? election.totalVotes : null;
  const registeredVoters = isLoaded ? election.registeredVoterCount : null;
  const turnout =
    isLoaded && registeredVoters > 0
      ? Math.min(100, (totalVotes / registeredVoters) * 100)
      : null;
  const hasFinalResult = election.status === "ended" && election.result.isAvailable;

  return (
    <div className="space-y-8 animate-page-in">
      <section className="flex flex-col justify-between gap-6 rounded-[1.75rem] border border-white/[0.07] bg-[#0a1511] p-6 sm:p-8 lg:flex-row lg:items-end lg:p-10">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge
              label={
                election.status === "active"
                  ? "Updating live"
                  : election.status === "ended"
                    ? "Final result"
                    : "Awaiting election"
              }
              variant={election.status}
              showDot
            />
            <span className="text-sm font-semibold text-slate-500">
              Read directly from BlockVote
            </span>
          </div>
          <h1 className="mt-6 text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl">
            Transparent results,
            <span className="block text-emerald-400">without a black box.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
            Every total is derived from the public contract state. Percentages are calculated in the browser from verified vote counts.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.055] p-5 lg:max-w-sm">
          <div className="flex items-start gap-3">
            <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <p className="text-sm leading-6 text-emerald-100/75">
              {isLoaded
                ? "Connected to verified contract data. Totals update after confirmed transactions."
                : "No mock totals are shown. Connect MetaMask on Hardhat Local to load verified results."}
            </p>
          </div>
        </div>
      </section>

      {hasFinalResult ? (
        <section className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] p-6 sm:p-8">
          <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-emerald-400/[0.08] blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="section-kicker">Official outcome</p>
              <h2 className="mt-2 text-3xl font-black tracking-[-0.04em] text-white">
                {election.result.isTie
                  ? "The election ended in a tie."
                  : `${election.result.label} wins the election.`}
              </h2>
            </div>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400 text-[#04110b]">
              <CheckIcon className="h-7 w-7" />
            </span>
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Election metrics">
        <MetricCard
          label="Total votes"
          value={totalVotes === null ? "—" : totalVotes.toLocaleString()}
          detail={isLoaded ? "Confirmed ballots" : "Awaiting verified data"}
          icon={ChartIcon}
        />
        <MetricCard
          label="Registered voters"
          value={
            registeredVoters === null ? "—" : registeredVoters.toLocaleString()
          }
          detail={isLoaded ? "Eligible wallets" : "Awaiting verified data"}
          icon={UsersIcon}
        />
        <MetricCard
          label="Voter turnout"
          value={turnout === null ? "—" : `${turnout.toFixed(1)}%`}
          detail={
            registeredVoters === 0
              ? "No registered voters"
              : isLoaded
                ? "Votes ÷ registered voters"
                : "Awaiting verified data"
          }
          icon={ShieldIcon}
        />
      </section>

      <section className="rounded-[1.4rem] border border-white/[0.07] bg-[#0b1612] p-5 sm:p-7">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker">Candidate comparison</p>
            <h2 className="mt-2 text-2xl font-black tracking-[-0.035em] text-white">
              Live vote distribution
            </h2>
          </div>
          <p className="text-sm font-semibold text-slate-500">
            {isLoaded ? `${totalVotes} verified votes` : "Verified data not connected"}
          </p>
        </div>

        <div className="space-y-4">
          {election.candidates.map((candidate) => (
            <CandidateResult
              key={candidate.id}
              candidate={candidate}
              isLoaded={isLoaded}
              isWinner={
                hasFinalResult &&
                !election.result.isTie &&
                election.result.winnerId === candidate.id
              }
              isTie={hasFinalResult && election.result.isTie}
            />
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-6">
          <p className="section-kicker">Election status</p>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-lg font-extrabold text-white capitalize">
                {isLoaded ? election.status : "Not connected"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {election.status === "active"
                  ? "Voting remains open until the contract deadline."
                  : election.status === "ended"
                    ? "Vote totals and result are final."
                    : "The administrator has not started voting yet."}
              </p>
            </div>
            <StatusBadge
              label={isLoaded ? election.status : "Awaiting data"}
              variant={isLoaded ? election.status : "neutral"}
              showDot
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-6">
          <p className="section-kicker">Integrity note</p>
          <p className="mt-4 text-sm leading-7 text-slate-400">
            BlockVote computes the winner from immutable candidate vote counts after the deadline. There is no administrative function that can edit or replace the result.
          </p>
        </div>
      </section>
    </div>
  );
}
