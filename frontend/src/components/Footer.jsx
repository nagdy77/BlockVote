import { BlockVoteMark, ShieldIcon } from "./Icons.jsx";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/[0.06] pb-28 pt-8 lg:pb-10">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <BlockVoteMark className="h-8 w-8" />
          <div>
            <p className="text-sm font-extrabold text-slate-200">BlockVote</p>
            <p className="text-xs text-slate-600">Blockchain &amp; Applications project</p>
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-600">
          <ShieldIcon className="h-4 w-4 text-emerald-500" />
          No backend. No database. Contract state is the source of truth.
        </p>
      </div>
    </footer>
  );
}
