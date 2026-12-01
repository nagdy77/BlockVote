import { AlertIcon, CheckIcon, CloseIcon, InfoIcon, SpinnerIcon } from "./Icons.jsx";

const presentation = {
  pending: {
    icon: SpinnerIcon,
    shell: "border-sky-400/20 bg-[#0b1a1e]",
    iconColor: "text-sky-300",
    role: "status",
  },
  success: {
    icon: CheckIcon,
    shell: "border-emerald-400/25 bg-[#0b1913]",
    iconColor: "text-emerald-300",
    role: "status",
  },
  rejected: {
    icon: AlertIcon,
    shell: "border-amber-400/25 bg-[#1a160b]",
    iconColor: "text-amber-300",
    role: "alert",
  },
  failed: {
    icon: AlertIcon,
    shell: "border-rose-400/25 bg-[#1a0d11]",
    iconColor: "text-rose-300",
    role: "alert",
  },
  info: {
    icon: InfoIcon,
    shell: "border-emerald-400/20 bg-[#0b1913]",
    iconColor: "text-emerald-300",
    role: "status",
  },
};

export function TransactionFeedback({ feedback, onDismiss }) {
  if (!feedback) return null;

  const view = presentation[feedback.status] ?? presentation.info;
  const Icon = view.icon;

  return (
    <aside
      role={view.role}
      aria-live={view.role === "alert" ? "assertive" : "polite"}
      className={`fixed right-4 bottom-24 z-[60] w-[calc(100%-2rem)] max-w-md animate-toast-in rounded-2xl border p-4 shadow-2xl shadow-black/50 backdrop-blur-xl lg:bottom-6 ${view.shell}`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 shrink-0 ${view.iconColor}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold text-white">{feedback.title}</p>
          <p className="mt-1 text-sm leading-6 text-slate-400">{feedback.message}</p>
          {feedback.hash ? (
            <p className="mt-2 truncate font-mono text-xs text-emerald-300">
              {feedback.hash}
            </p>
          ) : null}
        </div>
        {feedback.status !== "pending" ? (
          <button
            type="button"
            onClick={onDismiss}
            className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-white/[0.05] hover:text-white"
            aria-label="Dismiss notification"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </aside>
  );
}
