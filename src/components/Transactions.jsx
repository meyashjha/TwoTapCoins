import { useEffect, useState, useRef } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_2022_PROGRAM_ID, getTokenMetadata } from "@solana/spl-token";
import {PROGRAM_ID as METADATA_PROGRAM_ID,} from "@metaplex-foundation/mpl-token-metadata";
import { getTxType } from "../utils/transactionType";
import ShimmerUI from "./ShimmerUI";
import ConnectWalletPopup from "./ConnectWalletPopup";

const toNumber = (value) => Number(value || 0);

const extractSolActions = (tx, owner) => {
  const actions = [];
  const ownerStr = owner.toString();

  (tx.transaction.message.instructions || []).forEach((ix) => {
    if (ix.program !== "system" || ix.parsed?.type !== "transfer") return;
    const info = ix.parsed.info;

    if (info.source === ownerStr) {
      actions.push({
        type: "SOL_SENT",
        amount: info.lamports / LAMPORTS_PER_SOL,
        to: info.destination,
      });
    }

    if (info.destination === ownerStr) {
      actions.push({
        type: "SOL_RECEIVED",
        amount: info.lamports / LAMPORTS_PER_SOL,
        from: info.source,
      });
    }
  });

  return actions;
};

function Transactions() {
  const { publicKey } = useWallet();
  const { connection } = useConnection();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const cache = useRef({});

  const fetchMetadata = async (mintAddress) => {
    try {
      if (cache.current[mintAddress]) return cache.current[mintAddress];

      const mintPubkey = new PublicKey(mintAddress);
      const accountInfo = await connection.getAccountInfo(mintPubkey);
      if (!accountInfo) return null;

      if (accountInfo.owner.equals(TOKEN_2022_PROGRAM_ID)) {
        const tokenMetadata = await getTokenMetadata(
          connection,
          mintPubkey,
          "confirmed",
          TOKEN_2022_PROGRAM_ID
        );

        if (tokenMetadata) {
          let image = null;

          if (tokenMetadata.uri) {
            try {
              const json = await fetch(tokenMetadata.uri.trim()).then((r) => r.json());
              image = json.image || null;
            } catch {
              image = null;
            }
          }

          const result = {
            name: tokenMetadata.name,
            symbol: tokenMetadata.symbol,
            image,
          };

          cache.current[mintAddress] = result;
          return result;
        }
      }

      const [metadataPDA] = PublicKey.findProgramAddressSync(
        [
          Buffer.from("metadata"),
          METADATA_PROGRAM_ID.toBuffer(),
          mintPubkey.toBuffer(),
        ],
        METADATA_PROGRAM_ID
      );

      const metadataAccount = await Metadata.fromAccountAddress(connection, metadataPDA);

      if (!metadataAccount?.data?.uri) return null;

      const uri = metadataAccount.data.uri.trim();
      if (!uri) return null;

      const json = await fetch(uri).then((r) => r.json());

      const result = {
        name: json.name,
        symbol: json.symbol,
        image: json.image,
      };

      cache.current[mintAddress] = result;
      return result;
    } catch {
      return null;
    }
  };

  const extractTokenActions = async (tx, owner) => {
    const pre = tx.meta.preTokenBalances || [];
    const post = tx.meta.postTokenBalances || [];
    const ownerStr = owner.toString();

    const ownerPostBalances = post.filter((b) => b.owner === ownerStr);

    const tokenActions = await Promise.all(
      ownerPostBalances.map(async (postBal) => {
        const preBal = pre.find((p) => p.mint === postBal.mint && p.owner === ownerStr);
        const preAmount = toNumber(preBal?.uiTokenAmount?.uiAmountString);
        const postAmount = toNumber(postBal?.uiTokenAmount?.uiAmountString);
        const diff = postAmount - preAmount;

        if (diff === 0) return null;

        const metadata = await fetchMetadata(postBal.mint);
        const isSpam = !metadata?.name || !metadata?.symbol;

        return {
          type: diff > 0 ? "TOKEN_RECEIVED" : "TOKEN_SENT",
          mint: postBal.mint,
          amount: Math.abs(diff),
          metadata,
          spam: isSpam,
        };
      })
    );

    return tokenActions.filter(Boolean);
  };

  useEffect(() => {
    if (!publicKey) return;

    const load = async () => {
      try {
        setLoading(true);
        const signatures = await connection.getSignaturesForAddress(publicKey, { limit: 30 });

        const txResults = await Promise.all(
          signatures.map(async (sig) => {
            const tx = await connection.getParsedTransaction(sig.signature, {
              maxSupportedTransactionVersion: 0,
            });

            if (!tx || !tx.meta) return null;

            const solActions = extractSolActions(tx, publicKey);
            const tokenActions = await extractTokenActions(tx, publicKey);

            return {
              signature: sig.signature,
              blockTime: tx.blockTime,
              txType: getTxType(tx),
              actions: [...solActions, ...tokenActions],
            };
          })
        );

        setTransactions(txResults.filter(Boolean));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [publicKey, connection]);

  if (!publicKey) {
    return (
      <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
        <ConnectWalletPopup
          open
          title="Connect Wallet"
          message="Connect your wallet to view your transaction history."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl p-4 md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-slate-100">Transactions</h2>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300">
          {transactions.length} recent
        </span>
      </div>

      {loading && <ShimmerUI rows={4} showHeader={false} />}

      {!loading && transactions.length === 0 && (
        <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4 text-slate-300">
          No transactions found.
        </div>
      )}

      {!loading && transactions.map((tx, i) => (
        <div
          key={i}
          className="mb-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 shadow-sm"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-300">
              <span className="font-medium text-slate-100">Signature:</span>{" "}
              {tx.signature.slice(0, 20)}...
            </p>
            <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-xs text-slate-200">
              {tx.txType?.icon} {tx.txType?.type}
            </span>
          </div>

          {tx.blockTime && (
            <p className="mb-3 text-xs text-slate-400">
              <span className="font-medium text-slate-300">Time:</span>{" "}
              {new Date(tx.blockTime * 1000).toLocaleString()}
            </p>
          )}

          <div className="space-y-2">
            {tx.actions.map((action, j) => (
              <div key={j} className="rounded-lg border border-slate-700/80 bg-slate-950/50 p-3">
                {action.type === "TOKEN_SENT" || action.type === "TOKEN_RECEIVED" ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {action.metadata?.image ? (
                        <img
                          src={action.metadata.image}
                          alt={action.metadata.name}
                          className="h-10 w-10 rounded-md object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-800 text-slate-400">🪙</div>
                      )}

                      <div>
                        <p className="text-sm font-medium text-slate-100">
                          {action.metadata?.name || "Unknown"}
                        </p>
                        <p className="text-xs text-slate-400">
                          ${action.metadata?.symbol || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-100">
                        {action.type === "TOKEN_SENT" ? "🔴 Sent" : "🟢 Received"} {action.amount}
                      </p>
                      {action.spam && (
                        <span className="mt-1 inline-block rounded-full border border-red-800 bg-red-950 px-2 py-0.5 text-[10px] text-red-300">
                          SPAM
                        </span>
                      )}
                    </div>
                  </div>
                ) : action.type === "SOL_SENT" ? (
                  <p className="text-sm text-slate-200">🔴 Sent {action.amount} SOL to {action.to?.slice(0, 8)}...</p>
                ) : action.type === "SOL_RECEIVED" ? (
                  <p className="text-sm text-slate-200">🟢 Received {action.amount} SOL from {action.from?.slice(0, 8)}...</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Transactions;