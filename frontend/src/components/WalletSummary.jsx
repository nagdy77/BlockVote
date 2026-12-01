import { formatAddress } from "../blockchain/blockVoteService.js";
import { CheckIcon, CopyIcon, ShieldIcon, WalletIcon } from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

function getVoterLabel(wallet, voter) {
  if (wallet.status !== "connected") {
    return { label: "Connect to verify", variant: "neutral" };
  }
  if (!wallet.isCorrectNetwork) {
    return { label: "Network required", variant: "danger" };
  }
  if (voter.isRegistered === null) {
    return { label: "Checking eligibility", variant: "pending" };
  }
  if (!voter.isRegistered) {
    return { label: "Not registered", variant: "warning" };
  }
  if (voter.hasVoted) {
    return { label: "Vote recorded", variant: "success" };
  }
  return { label: "Eligible to vote", variant: "active" };
}

export function WalletSummary({ wallet, voter, onConnect, onCopy }) {
  const isConnected = wallet.status === "connected";
  const voterStatus = getVoterLabel(wallet, voter);

  return (
    <section className="rounded-2xl border border-white/[0.07] bg-[#0b1612]/90 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-slate-300">
            <WalletIcon />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-500">Connected wallet</p>
            <p className="mt-1 font-mono text-base font-bold text-slate-100">
              {isConnected ? formatAddress(wallet.address) : "Not connected"}
            </p>
          </div>
        </div>

        {isConnected ? (
          <button
            type="button"
            onClick={onCopy}
            className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-400 transition hover:bg-white/[0.05] hover:text-slate-200"
          >
            <CopyIcon className="h-4 w-4" />
            Copy
          </button>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            className="focus-ring min-h-10 rounded-lg bg-white/[0.06] px-4 text-sm font-bold text-white transition hover:bg-white/[0.1]"
          >
            Connect wallet
          </button>
        )}
      </div>

      <div className="my-5 h-px bg-white/[0.06]" />

      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <ShieldIcon className="h-4 w-4" />
            Eligibility
          </dt>
          <dd>
            <StatusBadge {...voterStatus} showDot />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <CheckIcon className="h-4 w-4" />
            Network
          </dt>
          <dd className="text-right text-sm font-bold text-slate-300">
            {isConnected ? wallet.networkName : "Not connected"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
