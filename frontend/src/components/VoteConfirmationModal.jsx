import { useEffect, useRef } from "react";
import { AlertIcon, CloseIcon, ShieldIcon, SpinnerIcon, VoteIcon } from "./Icons.jsx";

export function VoteConfirmationModal({
  candidate,
  isOpen,
  transactionStatus,
  onClose,
  onConfirm,
}) {
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && transactionStatus !== "pending") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousElement?.focus?.();
    };
  }, [isOpen, onClose, transactionStatus]);

  if (!isOpen || !candidate) return null;

  const isPending = transactionStatus === "pending";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={isPending ? undefined : onClose}
        aria-label="Close vote confirmation"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="vote-confirmation-title"
        className="relative z-10 w-full max-w-lg rounded-[1.5rem] border border-white/[0.09] bg-[#0a1511] p-6 shadow-2xl shadow-black/60 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="focus-ring absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed"
          aria-label="Close"
        >
          <CloseIcon />
        </button>

        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/[0.09] text-emerald-400">
          <VoteIcon className="h-6 w-6" />
        </span>
        <p className="section-kicker mt-6">Confirm ballot</p>
        <h2
          id="vote-confirmation-title"
          className="mt-2 pr-8 text-3xl font-black tracking-[-0.04em] text-white"
        >
          Vote for {candidate.name}?
        </h2>
        <p className="mt-4 text-base leading-7 text-slate-400">
          MetaMask will ask you to sign one transaction for candidate ID {candidate.id}. The contract does not allow a second vote or a changed selection.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.06] p-4 text-sm leading-6 text-amber-100/80">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <p>Review the selected candidate before confirming. This action is irreversible after blockchain confirmation.</p>
        </div>

        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-slate-500">
          <ShieldIcon className="h-4 w-4 text-emerald-400" />
          Smart contract enforces one vote per registered wallet
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="focus-ring min-h-12 rounded-xl border border-white/[0.08] px-5 text-sm font-extrabold text-slate-300 transition hover:bg-white/[0.05] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="focus-ring inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-sm font-black text-[#04110b] transition hover:bg-emerald-300 disabled:cursor-wait disabled:bg-emerald-400/60"
          >
            {isPending ? (
              <>
                <SpinnerIcon />
                Confirming
              </>
            ) : (
              "Confirm vote"
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
