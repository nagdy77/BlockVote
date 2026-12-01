import { CheckIcon, VoteIcon } from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

function CandidateAvatar({ candidate }) {
  if (candidate.imageUrl) {
    return (
      <img
        src={candidate.imageUrl}
        alt={`${candidate.name} profile`}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div
      className="candidate-placeholder relative grid h-full w-full place-items-center overflow-hidden"
      role="img"
      aria-label={`Profile image placeholder for ${candidate.name}`}
    >
      <span className="absolute top-5 h-24 w-24 rounded-full border border-emerald-300/15 bg-emerald-400/[0.08]" />
      <span className="absolute top-10 h-16 w-16 rounded-full bg-[#203c31]" />
      <span className="absolute top-[6.6rem] h-36 w-40 rounded-t-[50%] bg-[#193228]" />
      <span className="absolute right-4 bottom-4 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-sm font-bold text-emerald-300 backdrop-blur">
        {candidate.initials}
      </span>
    </div>
  );
}

export function CandidateCard({
  candidate,
  disabled,
  disabledReason,
  isSelected,
  hasVotedForCandidate,
  onSelect,
}) {
  const votesKnown = candidate.voteCount !== null;

  return (
    <article
      className={`candidate-card group overflow-hidden rounded-[1.4rem] border bg-[#0b1612] transition duration-300 ${
        isSelected
          ? "border-emerald-400/60 shadow-[0_0_0_1px_rgba(52,211,153,.16),0_24px_60px_rgba(0,0,0,.24)]"
          : "border-white/[0.07] hover:border-white/[0.13]"
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden border-b border-white/[0.06] bg-[#0d1c16]">
        <CandidateAvatar candidate={candidate} />
        <div className="absolute top-4 left-4">
          <StatusBadge
            label={`Candidate ID ${candidate.id}`}
            variant="neutral"
          />
        </div>
        {hasVotedForCandidate ? (
          <div className="absolute top-4 right-4">
            <StatusBadge label="Your vote" variant="success" showDot />
          </div>
        ) : null}
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold tracking-[-0.025em] text-white">
              {candidate.name}
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {candidate.description}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold tracking-[0.08em] text-slate-600 uppercase">
              Live votes
            </p>
            <p className="mt-1 text-xl font-black text-slate-200">
              {votesKnown ? candidate.voteCount.toLocaleString() : "—"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(candidate)}
          disabled={disabled || hasVotedForCandidate}
          aria-pressed={isSelected}
          className={`focus-ring mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold transition ${
            isSelected
              ? "bg-emerald-400 text-[#04110b]"
              : "bg-white/[0.06] text-slate-200 hover:bg-emerald-400 hover:text-[#04110b]"
          } disabled:cursor-not-allowed disabled:bg-white/[0.035] disabled:text-slate-600`}
        >
          {hasVotedForCandidate ? (
            <>
              <CheckIcon className="h-5 w-5" />
              Vote recorded
            </>
          ) : (
            <>
              <VoteIcon className="h-5 w-5" />
              {disabled ? disabledReason : "Select candidate"}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
