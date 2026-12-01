import { formatAddress } from "../blockchain/blockVoteService.js";
import { NAVIGATION_ITEMS } from "../constants.js";
import { BlockVoteMark, WalletIcon } from "./Icons.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

export function Header({ activeView, onNavigate, onConnect, wallet }) {
  const isConnected = wallet.status === "connected";
  const isConnecting = wallet.status === "connecting";

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#06100c]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.75rem] max-w-[90rem] items-center justify-between gap-6 px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          className="focus-ring flex items-center gap-3 rounded-xl text-left"
          onClick={() => onNavigate("vote")}
          aria-label="BlockVote home"
        >
          <BlockVoteMark />
          <span>
            <span className="block text-[1.05rem] font-extrabold tracking-[-0.03em] text-white">
              Block<span className="text-emerald-400">Vote</span>
            </span>
            <span className="block text-[0.72rem] font-semibold tracking-[0.08em] text-slate-500 uppercase">
              On-chain election
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-1 lg:flex" aria-label="Primary navigation">
          {NAVIGATION_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={activeView === item.id ? "page" : undefined}
              className={`focus-ring min-h-10 rounded-lg px-5 text-sm font-semibold transition-colors ${
                activeView === item.id
                  ? "bg-white/[0.08] text-white shadow-sm"
                  : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {isConnected && !wallet.isCorrectNetwork ? (
            <div className="hidden sm:block">
              <StatusBadge label="Wrong network" variant="danger" showDot />
            </div>
          ) : null}

          <button
            type="button"
            onClick={onConnect}
            disabled={isConnecting}
            className="focus-ring group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] px-3.5 text-sm font-bold text-emerald-200 transition hover:border-emerald-400/45 hover:bg-emerald-400/[0.14] sm:px-4"
          >
            <WalletIcon className="h-[1.1rem] w-[1.1rem]" />
            <span className="hidden sm:inline">
              {isConnected
                ? formatAddress(wallet.address)
                : isConnecting
                  ? "Connecting..."
                  : "Connect MetaMask"}
            </span>
            <span className="sm:hidden">
              {isConnected
                ? formatAddress(wallet.address)
                : isConnecting
                  ? "Connecting"
                  : "Connect"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileNavigation({ activeView, onNavigate }) {
  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-3 rounded-2xl border border-white/[0.08] bg-[#09130f]/95 p-1.5 shadow-2xl shadow-black/40 backdrop-blur-xl lg:hidden"
      aria-label="Mobile navigation"
    >
      {NAVIGATION_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onNavigate(item.id)}
          aria-current={activeView === item.id ? "page" : undefined}
          className={`focus-ring min-h-12 rounded-xl text-sm font-bold transition ${
            activeView === item.id
              ? "bg-emerald-400/[0.12] text-emerald-300"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
