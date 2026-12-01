import { useState } from "react";
import { isAddress } from "ethers";
import {
  AdminIcon,
  ChartIcon,
  ClockIcon,
  LockIcon,
  ShieldIcon,
  UsersIcon,
} from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

function LockedAdminState({ wallet, onConnect }) {
  const isDisconnected = wallet.status !== "connected";

  return (
    <section className="mx-auto max-w-3xl rounded-[1.75rem] border border-white/[0.07] bg-[#0a1511] p-7 text-center sm:p-10 lg:p-14">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.07] text-emerald-400">
        <LockIcon className="h-7 w-7" />
      </span>
      <p className="section-kicker mt-7">Restricted access</p>
      <h1 className="mt-3 text-3xl font-black tracking-[-0.04em] text-white sm:text-4xl">
        Administrator wallet required
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-400">
        The smart contract grants administrative controls only to its immutable deployer address. Connect that wallet to register voters and start the election.
      </p>
      <button
        type="button"
        onClick={onConnect}
        className="focus-ring mt-7 min-h-12 rounded-xl bg-emerald-400 px-6 text-sm font-black text-[#04110b] transition hover:bg-emerald-300"
      >
        {isDisconnected ? "Connect administrator wallet" : "Verify administrator access"}
      </button>
      <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/[0.06] bg-black/15 p-4 text-left text-sm leading-6 text-slate-500">
        <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
        <p>
          Access is determined from <code className="text-slate-300">administrator()</code> on the deployed contract—not from a frontend password or database.
        </p>
      </div>
    </section>
  );
}

export function AdminDashboard({
  wallet,
  election,
  isAdministrator,
  transactionStatus,
  onConnect,
  onRegisterVoter,
  onStartElection,
}) {
  const [voterAddress, setVoterAddress] = useState("");
  const [duration, setDuration] = useState("24");
  const [durationUnit, setDurationUnit] = useState("hours");
  const [validationMessage, setValidationMessage] = useState("");

  if (!isAdministrator) {
    return (
      <div className="animate-page-in">
        <LockedAdminState wallet={wallet} onConnect={onConnect} />
      </div>
    );
  }

  const isBusy = transactionStatus === "pending";
  const registrationClosed = election.electionStarted;

  function submitVoter(event) {
    event.preventDefault();
    if (!isAddress(voterAddress)) {
      setValidationMessage("Enter a valid Ethereum wallet address.");
      return;
    }
    setValidationMessage("");
    onRegisterVoter(voterAddress);
  }

  function submitElection(event) {
    event.preventDefault();
    const numericDuration = Number(duration);
    if (!Number.isFinite(numericDuration) || numericDuration <= 0) {
      setValidationMessage("Duration must be greater than zero.");
      return;
    }
    const multipliers = { minutes: 60, hours: 3_600, days: 86_400 };
    setValidationMessage("");
    onStartElection(Math.round(numericDuration * multipliers[durationUnit]));
  }

  return (
    <div className="space-y-8 animate-page-in">
      <section className="flex flex-col justify-between gap-6 rounded-[1.75rem] border border-white/[0.07] bg-[#0a1511] p-6 sm:p-8 lg:flex-row lg:items-end lg:p-10">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <StatusBadge label="Administrator verified" variant="success" showDot />
            <span className="text-sm font-semibold text-slate-500">Contract deployer</span>
          </div>
          <h1 className="mt-6 text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl">
            Election administration
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-400">
            Register eligible wallets, configure the voting window, and monitor the on-chain election from one secure workspace.
          </p>
        </div>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400/[0.09] text-emerald-400">
          <AdminIcon className="h-7 w-7" />
        </span>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-5">
          <UsersIcon className="h-5 w-5 text-emerald-400" />
          <p className="mt-4 text-sm font-semibold text-slate-500">Registered voters</p>
          <p className="mt-2 text-2xl font-black text-white">
            {election.isLoaded ? election.registeredVoterCount.toLocaleString() : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-5">
          <ChartIcon className="h-5 w-5 text-emerald-400" />
          <p className="mt-4 text-sm font-semibold text-slate-500">Votes cast</p>
          <p className="mt-2 text-2xl font-black text-white">
            {election.isLoaded ? election.totalVotes.toLocaleString() : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-5">
          <ClockIcon className="h-5 w-5 text-emerald-400" />
          <p className="mt-4 text-sm font-semibold text-slate-500">Election state</p>
          <p className="mt-2 text-2xl font-black text-white capitalize">
            {election.isLoaded ? election.status : "—"}
          </p>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <form
          className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-6 sm:p-7"
          onSubmit={submitVoter}
        >
          <p className="section-kicker">Voter registry</p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.035em] text-white">
            Register a voter wallet
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Each registered address receives one ballot. Registration closes permanently when voting starts.
          </p>

          <label htmlFor="voter-address" className="mt-6 block text-sm font-bold text-slate-300">
            Ethereum wallet address
          </label>
          <input
            id="voter-address"
            type="text"
            value={voterAddress}
            onChange={(event) => setVoterAddress(event.target.value.trim())}
            placeholder="0x…"
            autoComplete="off"
            spellCheck="false"
            disabled={registrationClosed || isBusy}
            aria-describedby="voter-address-help"
            className="form-control mt-2"
          />
          <p id="voter-address-help" className="mt-2 text-sm text-slate-600">
            Verify the address carefully; registrations are stored on-chain.
          </p>

          <button
            type="submit"
            disabled={registrationClosed || isBusy}
            className="focus-ring mt-6 min-h-12 w-full rounded-xl bg-emerald-400 px-5 text-sm font-black text-[#04110b] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-white/[0.05] disabled:text-slate-600"
          >
            {registrationClosed ? "Registration closed" : "Register voter"}
          </button>
        </form>

        <form
          className="rounded-2xl border border-white/[0.07] bg-[#0b1612] p-6 sm:p-7"
          onSubmit={submitElection}
        >
          <p className="section-kicker">Election launch</p>
          <h2 className="mt-2 text-2xl font-black tracking-[-0.035em] text-white">
            Configure voting duration
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Starting is irreversible. The contract sets the deadline from the confirmed transaction timestamp.
          </p>

          <div className="mt-6 grid grid-cols-[1fr_auto] gap-3">
            <div>
              <label htmlFor="election-duration" className="block text-sm font-bold text-slate-300">
                Duration
              </label>
              <input
                id="election-duration"
                type="number"
                min="1"
                step="1"
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                disabled={registrationClosed || isBusy}
                className="form-control mt-2"
              />
            </div>
            <div>
              <label htmlFor="duration-unit" className="block text-sm font-bold text-slate-300">
                Unit
              </label>
              <select
                id="duration-unit"
                value={durationUnit}
                onChange={(event) => setDurationUnit(event.target.value)}
                disabled={registrationClosed || isBusy}
                className="form-control form-select mt-2 min-w-32"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={registrationClosed || isBusy}
            className="focus-ring mt-6 min-h-12 w-full rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-5 text-sm font-black text-emerald-200 transition hover:bg-emerald-400/[0.14] disabled:cursor-not-allowed disabled:border-white/[0.05] disabled:bg-white/[0.03] disabled:text-slate-600"
          >
            {registrationClosed ? "Election already started" : "Start election"}
          </button>
        </form>
      </section>

      {validationMessage ? (
        <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-4 text-sm font-semibold text-rose-200">
          {validationMessage}
        </p>
      ) : null}
    </div>
  );
}
