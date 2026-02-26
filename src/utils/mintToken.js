import { PublicKey, Transaction } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  createMintToCheckedInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";

const TOKEN_2022_PROGRAM = TOKEN_2022_PROGRAM_ID.toBase58();

const toBaseUnits = (amount, decimals) => {
  const amountText = String(amount).trim();
  if (!/^\d+(\.\d+)?$/.test(amountText)) {
    throw new Error("Invalid mint amount");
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

const parseReceiverPubkey = (receiverAddress) => {
  try {
    return new PublicKey(receiverAddress);
  } catch {
    throw new Error("Invalid receiver address");
  }
};

const isTokenProgramOwner = (owner) => {
  return owner?.equals?.(TOKEN_PROGRAM_ID) || owner?.equals?.(TOKEN_2022_PROGRAM_ID);
};

const resolveDestinationTokenAddress = async ({
  connection,
  receiverPubkey,
  mintPubkey,
  mintAddress,
  programId,
  payer,
  transaction,
}) => {
  const parsedAccount = await connection.getParsedAccountInfo(receiverPubkey);
  const value = parsedAccount.value;

  if (value && isTokenProgramOwner(value.owner)) {
    const parsed = value.data?.parsed;
    const accountMint = parsed?.info?.mint;
    const accountProgramOwner = value.owner?.toBase58?.();

    if (accountMint && accountMint !== mintAddress) {
      throw new Error("Receiver token account belongs to a different mint");
    }

    if (accountProgramOwner && accountProgramOwner !== programId.toBase58()) {
      throw new Error("Receiver token account uses a different token program");
    }

    return receiverPubkey;
  }

  const destinationTokenAddress = getAssociatedTokenAddressSync(
    mintPubkey,
    receiverPubkey,
    true,
    programId
  );

  const destinationAccountInfo = await connection.getAccountInfo(destinationTokenAddress);
  if (!destinationAccountInfo) {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        payer,
        destinationTokenAddress,
        receiverPubkey,
        mintPubkey,
        programId
      )
    );
  }

  return destinationTokenAddress;
};

export const mintTokenToAddress = async ({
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

  const mintAmount = Number(amount);
  if (!Number.isFinite(mintAmount) || mintAmount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  const mintPubkey = new PublicKey(mintAddress);
  const receiverPubkey = parseReceiverPubkey(receiverAddress);
  const programId = resolveProgramId(program);
  const amountInBaseUnits = toBaseUnits(amount, decimals);

  const transaction = new Transaction();

  const destinationTokenAddress = await resolveDestinationTokenAddress({
    connection,
    receiverPubkey,
    mintPubkey,
    mintAddress,
    programId,
    payer: wallet.publicKey,
    transaction,
  });

  transaction.add(
    createMintToCheckedInstruction(
      mintPubkey,
      destinationTokenAddress,
      wallet.publicKey,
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

export const mintTokenToSelf = async ({
  connection,
  wallet,
  mintAddress,
  amount,
  decimals,
  program,
}) => {
  return mintTokenToAddress({
    connection,
    wallet,
    mintAddress,
    receiverAddress: wallet.publicKey.toBase58(),
    amount,
    decimals,
    program,
  });
};
