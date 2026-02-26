import { useWalletModal } from "@solana/wallet-adapter-react-ui";

const ConnectWalletPopup = ({ open, onClose, title = "Connect Wallet", message }) => {
  const { setVisible } = useWalletModal();

  if (!open) return null;

  return (
    <div className="fixed left-1/2 top-1/2 z-40 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 p-2 pointer-events-none">
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-xl pointer-events-auto">
        <h2 className="text-base font-semibold text-slate-100">{title}</h2>
        <p className="mt-1 text-sm text-slate-300">
          {message || "Please connect your wallet to continue."}
        </p>

        <div className="mt-3 flex gap-2">
          <button
            onClick={() => setVisible(true)}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
          >
            Connect
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConnectWalletPopup;
