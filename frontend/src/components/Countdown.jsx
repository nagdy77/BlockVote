import { useCountdown } from "../hooks/useCountdown.js";
import { ClockIcon } from "./Icons.jsx";

const units = [
  ["days", "Days"],
  ["hours", "Hours"],
  ["minutes", "Minutes"],
  ["seconds", "Seconds"],
];

export function Countdown({ deadline, isActive }) {
  const time = useCountdown(deadline, isActive);

  return (
    <section
      className="rounded-2xl border border-white/[0.07] bg-[#0b1612]/90 p-5 sm:p-6"
      aria-label="Election countdown"
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-400">
          <ClockIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-bold text-slate-200">
            {isActive ? "Time remaining" : "Election countdown"}
          </p>
          <p className="mt-0.5 text-sm text-slate-500">
            {isActive ? "Closes automatically on-chain" : "Available when voting starts"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-live="polite">
        {units.map(([key, label]) => (
          <div
            key={key}
            className="rounded-xl border border-white/[0.05] bg-black/20 px-2 py-3 text-center sm:px-3"
          >
            <span className="countdown-number block font-mono text-xl font-bold tracking-tight text-white sm:text-2xl">
              {time[key]}
            </span>
            <span className="mt-1 block text-[0.68rem] font-semibold tracking-[0.08em] text-slate-500 uppercase sm:text-xs">
              {label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
