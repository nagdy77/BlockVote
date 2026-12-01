import { useMemo, useState } from "react";
import { AdminDashboard } from "./components/AdminDashboard.jsx";
import { Footer } from "./components/Footer.jsx";
import { Header, MobileNavigation } from "./components/Header.jsx";
import { ResultsDashboard } from "./components/ResultsDashboard.jsx";
import { TransactionFeedback } from "./components/TransactionFeedback.jsx";
import { VoteConfirmationModal } from "./components/VoteConfirmationModal.jsx";
import { VoteDashboard } from "./components/VoteDashboard.jsx";
import { useBlockVote } from "./hooks/useBlockVote.js";

function App() {
  const [activeView, setActiveView] = useState("vote");
  const [selectedCandidateId, setSelectedCandidateId] = useState(0);
  const [isVoteModalOpen, setVoteModalOpen] = useState(false);
  const [localFeedback, setLocalFeedback] = useState(null);
  const {
    wallet,
    voter,
    election,
    isAdministrator,
    transaction,
    isTransactionPending,
    connectWallet,
    switchNetwork,
    submitVote,
    registerVoter,
    startElection,
    dismissTransaction,
  } = useBlockVote();

  const selectedCandidate = useMemo(
    () =>
      election.candidates.find(
        (candidate) => candidate.id === selectedCandidateId,
      ) ?? null,
    [election.candidates, selectedCandidateId],
  );
  const visibleFeedback = transaction ?? localFeedback;

  async function handleCopy() {
    if (!wallet.address) return;

    try {
      await navigator.clipboard.writeText(wallet.address);
      setLocalFeedback({
        status: "success",
        title: "Wallet address copied",
        message: "The connected address is now on your clipboard.",
      });
    } catch {
      setLocalFeedback({
        status: "failed",
        title: "Could not copy address",
        message: "Copy the wallet address manually from the wallet panel.",
      });
    }
  }

  function handleCandidateSelect(candidate) {
    setSelectedCandidateId(candidate.id);
    setVoteModalOpen(true);
  }

  async function handleVoteConfirmation() {
    const succeeded = await submitVote(selectedCandidateId);
    if (succeeded) setVoteModalOpen(false);
  }

  function dismissFeedback() {
    if (transaction) dismissTransaction();
    else setLocalFeedback(null);
  }

  return (
    <div className="min-h-screen bg-[#06100c] text-slate-100">
      <a
        href="#main-content"
        className="focus-ring fixed top-3 left-3 z-[100] -translate-y-20 rounded-lg bg-emerald-300 px-4 py-2 font-bold text-emerald-950 transition focus:translate-y-0"
      >
        Skip to content
      </a>

      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onConnect={connectWallet}
        wallet={wallet}
      />

      <div className="app-backdrop" aria-hidden="true" />

      <main
        id="main-content"
        className="relative z-10 mx-auto max-w-[90rem] px-4 pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10"
      >
        {activeView === "vote" ? (
          <VoteDashboard
            wallet={wallet}
            voter={voter}
            election={election}
            transactionStatus={transaction?.status ?? "idle"}
            selectedCandidateId={selectedCandidateId}
            onSelectCandidate={handleCandidateSelect}
            onConnect={connectWallet}
            onSwitchNetwork={switchNetwork}
            onCopy={handleCopy}
            onOpenResults={() => setActiveView("results")}
          />
        ) : null}

        {activeView === "results" ? (
          <ResultsDashboard election={election} />
        ) : null}

        {activeView === "admin" ? (
          <AdminDashboard
            wallet={wallet}
            election={election}
            isAdministrator={isAdministrator}
            transactionStatus={transaction?.status ?? "idle"}
            onConnect={connectWallet}
            onRegisterVoter={registerVoter}
            onStartElection={startElection}
          />
        ) : null}

        <Footer />
      </main>

      <MobileNavigation
        activeView={activeView}
        onNavigate={setActiveView}
      />

      <VoteConfirmationModal
        candidate={selectedCandidate}
        isOpen={isVoteModalOpen}
        transactionStatus={transaction?.status ?? "idle"}
        onClose={() => {
          if (!isTransactionPending) setVoteModalOpen(false);
        }}
        onConfirm={handleVoteConfirmation}
      />

      <TransactionFeedback
        feedback={visibleFeedback}
        onDismiss={dismissFeedback}
      />
    </div>
  );
}

export default App;
