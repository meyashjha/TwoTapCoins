import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getWalletTokenHoldings, TOKEN_PROGRAMS } from "../utils/tokenHoldings";
import { sendSolToAddress, sendTokenToAddress } from "../utils/sendToken";
import ShimmerUI from "./ShimmerUI";
import ConnectWalletPopup from "./ConnectWalletPopup";

const SOL_SEND_KEY = "__SOL__";

const YourHoldings = () => {
  const wallet = useWallet();
  const { publicKey } = wallet;
  const { connection } = useConnection();

  const [loading, setLoading] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [tokenBalances, setTokenBalances] = useState([]);
  const [expandedSendMint, setExpandedSendMint] = useState("");
  const [sendForms, setSendForms] = useState({});
  const [sendingMint, setSendingMint] = useState("");
  const [sendStatus, setSendStatus] = useState({});
  const metadataCache = useRef({});

  const loadHoldings = useCallback(async () => {
    if (!publicKey) return;

    try {
      setLoading(true);

      const [solLamports, holdings] = await Promise.all([
        connection.getBalance(publicKey),
        getWalletTokenHoldings(connection, publicKey, metadataCache),
      ]);

      setSolBalance(solLamports / LAMPORTS_PER_SOL);
      setTokenBalances(holdings);
    } catch (error) {
      console.error("Failed to load holdings", error);
    } finally {
      setLoading(false);
    }
  }, [publicKey, connection]);

  useEffect(() => {
    loadHoldings();
  }, [loadHoldings]);

  const updateSendField = (mint, field, value) => {
    setSendForms((prev) => ({
      ...prev,
      [mint]: {
        ...prev[mint],
        [field]: value,
      },
    }));
  };

  const handleSend = async (token) => {
    const form = sendForms[token.mint] || {};
    const receiverAddress = (form.receiverAddress || "").trim();
    const amount = (form.amount || "").trim();

    setSendStatus((prev) => ({
      ...prev,
      [token.mint]: { error: "", success: "" },
    }));

    if (!receiverAddress || !amount) {
      setSendStatus((prev) => ({
        ...prev,
        [token.mint]: { error: "Receiver address and amount are required.", success: "" },
      }));
      return;
    }

    try {
      setSendingMint(token.mint);

      const signature = await sendTokenToAddress({
        connection,
        wallet,
        mintAddress: token.mint,
        receiverAddress,
        amount,
        decimals: token.decimals,
        program: token.program,
      });

      setSendStatus((prev) => ({
        ...prev,
        [token.mint]: { error: "", success: `Sent successfully. Tx: ${signature.slice(0, 14)}...` },
      }));

      setSendForms((prev) => ({
        ...prev,
        [token.mint]: { receiverAddress: "", amount: "" },
      }));

      await loadHoldings();
    } catch (error) {
      setSendStatus((prev) => ({
        ...prev,
        [token.mint]: { error: error?.message || "Failed to send token", success: "" },
      }));
    } finally {
      setSendingMint("");
    }
  };

  const handleSendSol = async () => {
    const form = sendForms[SOL_SEND_KEY] || {};
    const receiverAddress = (form.receiverAddress || "").trim();
    const amount = (form.amount || "").trim();

    setSendStatus((prev) => ({
      ...prev,
      [SOL_SEND_KEY]: { error: "", success: "" },
    }));

    if (!receiverAddress || !amount) {
      setSendStatus((prev) => ({
        ...prev,
        [SOL_SEND_KEY]: { error: "Receiver address and amount are required.", success: "" },
      }));
      return;
    }

    try {
      setSendingMint(SOL_SEND_KEY);

      const signature = await sendSolToAddress({
        connection,
        wallet,
        receiverAddress,
        amount,
      });

      setSendStatus((prev) => ({
        ...prev,
        [SOL_SEND_KEY]: { error: "", success: `SOL sent. Tx: ${signature.slice(0, 14)}...` },
      }));

      setSendForms((prev) => ({
        ...prev,
        [SOL_SEND_KEY]: { receiverAddress: "", amount: "" },
      }));

      await loadHoldings();
    } catch (error) {
      setSendStatus((prev) => ({
        ...prev,
        [SOL_SEND_KEY]: { error: error?.message || "Failed to send SOL", success: "" },
      }));
    } finally {
      setSendingMint("");
    }
  };

  const totalAssets = useMemo(() => tokenBalances.length + 1, [tokenBalances.length]);

  const getSendButtonClass = (isOpen) =>
    `rounded-full border px-3 py-1 text-xs ${
      isOpen
        ? "border-blue-500 bg-blue-900 text-blue-100"
        : "border-blue-700 bg-blue-900/50 text-blue-200 hover:bg-blue-900"
    }`;

  if (!publicKey) {
    return (
      <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
        <ConnectWalletPopup
          open
          title="Connect Wallet"
          message="Connect your wallet to view holdings and send assets."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-100">Your Holdings</h2>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
          {totalAssets} assets
        </span>
      </div>

      {loading && (
        <ShimmerUI rows={3} showHeader={false} />
      )}

      {!loading && (
        <>
          <div className="mb-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-100">Solana</p>
                <p className="text-xs text-slate-400">Native Balance</p>
              </div>
              <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
                ◎ {solBalance}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => setExpandedSendMint((prev) => (prev === SOL_SEND_KEY ? "" : SOL_SEND_KEY))}
                className={getSendButtonClass(expandedSendMint === SOL_SEND_KEY)}
              >
                Send
              </button>
            </div>

            {expandedSendMint === SOL_SEND_KEY && (
              <div className="mt-3 space-y-2 rounded-lg border border-slate-700/80 bg-slate-950/50 p-3">
                <input
                  className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                  placeholder="Receiver wallet address"
                  value={sendForms[SOL_SEND_KEY]?.receiverAddress || ""}
                  onChange={(e) => updateSendField(SOL_SEND_KEY, "receiverAddress", e.target.value)}
                />
                <input
                  className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                  placeholder="Amount in SOL"
                  value={sendForms[SOL_SEND_KEY]?.amount || ""}
                  onChange={(e) => updateSendField(SOL_SEND_KEY, "amount", e.target.value)}
                />

                {sendStatus[SOL_SEND_KEY]?.error && (
                  <p className="text-xs text-red-400">{sendStatus[SOL_SEND_KEY].error}</p>
                )}
                {sendStatus[SOL_SEND_KEY]?.success && (
                  <p className="text-xs text-green-400">{sendStatus[SOL_SEND_KEY].success}</p>
                )}

                <button
                  onClick={handleSendSol}
                  disabled={sendingMint === SOL_SEND_KEY}
                  className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-60"
                >
                  {sendingMint === SOL_SEND_KEY ? "Sending..." : "Confirm Send"}
                </button>
              </div>
            )}
          </div>

          {tokenBalances.length === 0 ? (
            <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-slate-300">
              No token balances found.
            </div>
          ) : (
            tokenBalances.map((token) => (
              <div
                key={token.mint}
                className="mb-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-3">
                      {token.metadata?.image ? (
                        <img
                          src={token.metadata.image}
                          alt={token.metadata?.name || token.mint}
                          className="h-10 w-10 rounded-md object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-800 text-slate-400">🪙</div>
                      )}

                      <div>
                        <p className="text-sm font-medium text-slate-100">
                          {token.metadata?.name || `${token.mint.slice(0, 8)}...${token.mint.slice(-6)}`}
                        </p>
                        <p className="text-xs text-slate-400">
                          {token.metadata?.symbol ? `$${token.metadata.symbol}` : "Unknown symbol"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-100">{token.amount.toLocaleString()}</p>
                    <p className="text-xs text-slate-400">Balance</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
                    {token.program === TOKEN_PROGRAMS.TOKEN_2022_PROGRAM ? "Token-2022" : "Token Program"}
                  </span>
                  <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
                    Decimals: {token.decimals}
                  </span>
                  <button
                    onClick={() => setExpandedSendMint((prev) => (prev === token.mint ? "" : token.mint))}
                    className={getSendButtonClass(expandedSendMint === token.mint)}
                  >
                    Send
                  </button>
                </div>

                {expandedSendMint === token.mint && (
                  <div className="mt-3 space-y-2 rounded-lg border border-slate-700/80 bg-slate-950/50 p-3">
                    <input
                      className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                      placeholder="Receiver wallet address"
                      value={sendForms[token.mint]?.receiverAddress || ""}
                      onChange={(e) => updateSendField(token.mint, "receiverAddress", e.target.value)}
                    />
                    <input
                      className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                      placeholder="Amount"
                      value={sendForms[token.mint]?.amount || ""}
                      onChange={(e) => updateSendField(token.mint, "amount", e.target.value)}
                    />

                    {sendStatus[token.mint]?.error && (
                      <p className="text-xs text-red-400">{sendStatus[token.mint].error}</p>
                    )}
                    {sendStatus[token.mint]?.success && (
                      <p className="text-xs text-green-400">{sendStatus[token.mint].success}</p>
                    )}

                    <button
                      onClick={() => handleSend(token)}
                      disabled={sendingMint === token.mint}
                      className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-60"
                    >
                      {sendingMint === token.mint ? "Sending..." : "Confirm Send"}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
};

export default YourHoldings;