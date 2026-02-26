import { useCallback, useEffect, useRef, useState } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getMint,
} from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { getWalletTokenHoldings, TOKEN_PROGRAMS } from "../utils/tokenHoldings";
import { mintTokenToAddress, mintTokenToSelf } from "../utils/mintToken";
import ShimmerUI from "./ShimmerUI";
import ConnectWalletPopup from "./ConnectWalletPopup";

const buildActionKey = (mint, action) => `${mint}:${action}`;

export default function YourTokens() {
  const wallet = useWallet();
  const { publicKey } = wallet;
  const { connection } = useConnection();

  const [mintableTokens, setMintableTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeActionKey, setActiveActionKey] = useState("");
  const [actionForms, setActionForms] = useState({});
  const [actionStatus, setActionStatus] = useState({});
  const [mintingKey, setMintingKey] = useState("");
  const metadataCache = useRef({});

  const fetchTokens = useCallback(async () => {
    if (!publicKey) return;

    try {
      setLoading(true);

      const holdings = await getWalletTokenHoldings(
        connection,
        publicKey,
        metadataCache,
        { includeZero: true }
      );

      const mintable = [];

      for (const token of holdings) {
        const isToken2022 = token.program === TOKEN_PROGRAMS.TOKEN_2022_PROGRAM;

        const mintInfo = await getMint(
          connection,
          new PublicKey(token.mint),
          undefined,
          isToken2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID
        );

        if (mintInfo.mintAuthority && mintInfo.mintAuthority.equals(publicKey)) {
          mintable.push({
            mint: token.mint,
            supply: mintInfo.supply.toString(),
            decimals: mintInfo.decimals,
            metadata: token.metadata,
            program: token.program,
          });
        }
      }

      setMintableTokens(mintable);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [publicKey, connection]);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  const getActionButtonClass = (isActive) =>
    `rounded-full border px-3 py-1 text-xs ${
      isActive
        ? "border-blue-500 bg-blue-900 text-blue-100"
        : "border-blue-700 bg-blue-900/50 text-blue-200 hover:bg-blue-900"
    }`;

  const updateActionField = (key, field, value) => {
    setActionForms((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const handleMintSelf = async (token) => {
    const key = buildActionKey(token.mint, "mint");
    const amount = (actionForms[key]?.amount || "").trim();

    setActionStatus((prev) => ({
      ...prev,
      [key]: { error: "", success: "" },
    }));

    if (!amount) {
      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: "Amount is required.", success: "" },
      }));
      return;
    }

    try {
      setMintingKey(key);

      const signature = await mintTokenToSelf({
        connection,
        wallet,
        mintAddress: token.mint,
        amount,
        decimals: token.decimals,
        program: token.program,
      });

      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: "", success: `Minted successfully. Tx: ${signature.slice(0, 14)}...` },
      }));

      setActionForms((prev) => ({
        ...prev,
        [key]: { amount: "" },
      }));

      await fetchTokens();
    } catch (error) {
      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: error?.message || "Mint failed", success: "" },
      }));
    } finally {
      setMintingKey("");
    }
  };

  const handleMintTo = async (token) => {
    const key = buildActionKey(token.mint, "mintTo");
    const receiverAddress = (actionForms[key]?.receiverAddress || "").trim();
    const amount = (actionForms[key]?.amount || "").trim();

    setActionStatus((prev) => ({
      ...prev,
      [key]: { error: "", success: "" },
    }));

    if (!receiverAddress || !amount) {
      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: "Receiver address and amount are required.", success: "" },
      }));
      return;
    }

    try {
      setMintingKey(key);

      const signature = await mintTokenToAddress({
        connection,
        wallet,
        mintAddress: token.mint,
        receiverAddress,
        amount,
        decimals: token.decimals,
        program: token.program,
      });

      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: "", success: `Minted to receiver. Tx: ${signature.slice(0, 14)}...` },
      }));

      setActionForms((prev) => ({
        ...prev,
        [key]: { receiverAddress: "", amount: "" },
      }));

      await fetchTokens();
    } catch (error) {
      setActionStatus((prev) => ({
        ...prev,
        [key]: { error: error?.message || "Mint to failed", success: "" },
      }));
    } finally {
      setMintingKey("");
    }
  };

  if (!publicKey) {
    return (
      <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
        <ConnectWalletPopup
          open
          title="Connect Wallet"
          message="Connect your wallet to manage and mint your tokens."
        />
      </div>
    );
  }
  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
        <ShimmerUI rows={3} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-100">Your Mintable Tokens</h2>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
          {mintableTokens.length} tokens
        </span>
      </div>

      {mintableTokens.length === 0 && (
        <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-slate-300">
          You don't control mint authority for any tokens.
        </div>
      )}

      {mintableTokens.map((token) => (
        <div
          key={token.mint}
          className="mb-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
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

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
              Supply: {token.supply}
            </span>
            <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
              Decimals: {token.decimals}
            </span>
            <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
              {token.program === TOKEN_PROGRAMS.TOKEN_2022_PROGRAM ? "Token-2022" : "Token Program"}
            </span>
            <button
              onClick={() => {
                const key = buildActionKey(token.mint, "mint");
                setActiveActionKey((prev) => (prev === key ? "" : key));
              }}
              className={getActionButtonClass(activeActionKey === buildActionKey(token.mint, "mint"))}
            >
              Mint
            </button>
            <button
              onClick={() => {
                const key = buildActionKey(token.mint, "mintTo");
                setActiveActionKey((prev) => (prev === key ? "" : key));
              }}
              className={getActionButtonClass(activeActionKey === buildActionKey(token.mint, "mintTo"))}
            >
              Mint To
            </button>
          </div>

          {activeActionKey === buildActionKey(token.mint, "mint") && (
            <div className="mt-3 space-y-2 rounded-lg border border-slate-700/80 bg-slate-950/50 p-3">
              <input
                className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                placeholder="Amount to mint"
                value={actionForms[buildActionKey(token.mint, "mint")]?.amount || ""}
                onChange={(e) => updateActionField(buildActionKey(token.mint, "mint"), "amount", e.target.value)}
              />

              {actionStatus[buildActionKey(token.mint, "mint")]?.error && (
                <p className="text-xs text-red-400">{actionStatus[buildActionKey(token.mint, "mint")].error}</p>
              )}
              {actionStatus[buildActionKey(token.mint, "mint")]?.success && (
                <p className="text-xs text-green-400">{actionStatus[buildActionKey(token.mint, "mint")].success}</p>
              )}

              <button
                onClick={() => handleMintSelf(token)}
                disabled={mintingKey === buildActionKey(token.mint, "mint")}
                className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-60"
              >
                {mintingKey === buildActionKey(token.mint, "mint") ? "Minting..." : "Confirm Mint"}
              </button>
            </div>
          )}

          {activeActionKey === buildActionKey(token.mint, "mintTo") && (
            <div className="mt-3 space-y-2 rounded-lg border border-slate-700/80 bg-slate-950/50 p-3">
              <input
                className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                placeholder="Receiver wallet address"
                value={actionForms[buildActionKey(token.mint, "mintTo")]?.receiverAddress || ""}
                onChange={(e) => updateActionField(buildActionKey(token.mint, "mintTo"), "receiverAddress", e.target.value)}
              />
              <input
                className="w-full rounded border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100"
                placeholder="Amount to mint"
                value={actionForms[buildActionKey(token.mint, "mintTo")]?.amount || ""}
                onChange={(e) => updateActionField(buildActionKey(token.mint, "mintTo"), "amount", e.target.value)}
              />

              {actionStatus[buildActionKey(token.mint, "mintTo")]?.error && (
                <p className="text-xs text-red-400">{actionStatus[buildActionKey(token.mint, "mintTo")].error}</p>
              )}
              {actionStatus[buildActionKey(token.mint, "mintTo")]?.success && (
                <p className="text-xs text-green-400">{actionStatus[buildActionKey(token.mint, "mintTo")].success}</p>
              )}

              <button
                onClick={() => handleMintTo(token)}
                disabled={mintingKey === buildActionKey(token.mint, "mintTo")}
                className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-60"
              >
                {mintingKey === buildActionKey(token.mint, "mintTo") ? "Minting..." : "Confirm Mint To"}
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}