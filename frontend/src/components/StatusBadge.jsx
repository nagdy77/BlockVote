const styles = {
  pending: "border-slate-700 bg-slate-800/70 text-slate-300",
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  ended: "border-violet-400/25 bg-violet-400/10 text-violet-300",
  success: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  warning: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  danger: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  neutral: "border-slate-700 bg-slate-900 text-slate-400",
};

export function StatusBadge({ label, variant = "neutral", showDot = false }) {
  return (
    <span
      className={`inline-flex min-h-7 items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold ${styles[variant] ?? styles.neutral}`}
    >
      {showDot ? (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${variant === "active" || variant === "success" ? "bg-emerald-400" : "bg-current"}`}
        />
      ) : null}
      {label}
    </span>
  );
}
