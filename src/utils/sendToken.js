import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";

const TOKEN_2022_PROGRAM = TOKEN_2022_PROGRAM_ID.toBase58();

const toBaseUnits = (amount, decimals) => {
  const amountText = String(amount).trim();
  if (!/^\d+(\.\d+)?$/.test(amountText)) {
    throw new Error("Invalid token amount");
  }

  const [whole, fraction = ""] = amountText.split(".");
  const trimmedFraction = fraction.slice(0, decimals);
  const paddedFraction = trimmedFraction.padEnd(decimals, "0");
  const base = `${whole}${paddedFraction}`.replace(/^0+(?=\d)/, "") || "0";

  return BigInt(base);
};

const resolveProgramId = (program) => {
  if (program === TOKEN_2022_PROGRAM) {
    return TOKEN_2022_PROGRAM_ID;
  }

  return TOKEN_PROGRAM_ID;
};

export const sendTokenToAddress = async ({
  connection,
  wallet,
  mintAddress,
  receiverAddress,
  amount,
  decimals,
  program,
}) => {
  if (!wallet?.publicKey || !wallet?.sendTransaction) {
    throw new Error("Please connect your wallet first");
  }

  const transferAmount = Number(amount);
  if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  const owner = wallet.publicKey;
  const mintPubkey = new PublicKey(mintAddress);
  const receiverPubkey = new PublicKey(receiverAddress);
  const programId = resolveProgramId(program);
  const amountInBaseUnits = toBaseUnits(amount, decimals);

  const ownerTokenAccounts = await connection.getParsedTokenAccountsByOwner(owner, {
    programId,
  });

  const sourceTokenAccount = ownerTokenAccounts.value.find((account) => {
    const info = account.account.data.parsed.info;
    const accountMint = info?.mint;
    const accountAmount = Number(info?.tokenAmount?.uiAmountString || 0);
    return accountMint === mintAddress && accountAmount > 0;
  });

  if (!sourceTokenAccount) {
    throw new Error("No token account with balance found for this mint");
  }

  const sourceTokenAddress = sourceTokenAccount.pubkey;
  const destinationTokenAddress = getAssociatedTokenAddressSync(
    mintPubkey,
    receiverPubkey,
    false,
    programId
  );

  const destinationAccountInfo = await connection.getAccountInfo(destinationTokenAddress);

  const transaction = new Transaction();

  if (!destinationAccountInfo) {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        owner,
        destinationTokenAddress,
        receiverPubkey,
        mintPubkey,
        programId
      )
    );
  }

  transaction.add(
    createTransferCheckedInstruction(
      sourceTokenAddress,
      mintPubkey,
      destinationTokenAddress,
      owner,
      amountInBaseUnits,
      decimals,
      [],
      programId
    )
  );

  const signature = await wallet.sendTransaction(transaction, connection);
  await connection.confirmTransaction(signature, "confirmed");

  return signature;
};

export const sendSolToAddress = async ({ connection, wallet, receiverAddress, amount }) => {
  if (!wallet?.publicKey || !wallet?.sendTransaction) {
    throw new Error("Please connect your wallet first");
  }

  const transferAmount = Number(amount);
  if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  const toPubkey = new PublicKey(receiverAddress);
  const lamports = Math.round(transferAmount * LAMPORTS_PER_SOL);

  if (lamports <= 0) {
    throw new Error("Amount too small");
  }

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey,
      lamports,
    })
  );

  const signature = await wallet.sendTransaction(transaction, connection);
  await connection.confirmTransaction(signature, "confirmed");

  return signature;
};
