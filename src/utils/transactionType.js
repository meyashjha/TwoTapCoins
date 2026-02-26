const KNOWN_PROGRAMS = {
  JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4: "Jupiter",
  JUP4Fb2cqiRUcaTHdrPC8h2gNsA2ETXiPDD33WcGuJB: "Jupiter",
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "Raydium",
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: "Orca",
  TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: "Token Program",
  TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: "Token-2022",
  metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s: "Metaplex",
  "11111111111111111111111111111111": "System",
  ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: "Associated Token",
};

export const getTxType = (tx) => {
  const instructions = tx.transaction.message.instructions || [];
  const innerInstructions = tx.meta?.innerInstructions || [];

  const programIds = new Set();
  instructions.forEach((ix) => {
    if (ix.programId) programIds.add(ix.programId.toString());
    if (ix.program) programIds.add(ix.program);
  });
  innerInstructions.forEach((inner) => {
    inner.instructions?.forEach((ix) => {
      if (ix.programId) programIds.add(ix.programId.toString());
    });
  });

  const isSwap = [...programIds].some(
    (id) =>
      id.includes("JUP") ||
      KNOWN_PROGRAMS[id] === "Jupiter" ||
      KNOWN_PROGRAMS[id] === "Raydium" ||
      KNOWN_PROGRAMS[id] === "Orca"
  );
  if (isSwap) return { type: "Swap", icon: "🔄" };

  for (const ix of instructions) {
    const parsedType = ix.parsed?.type;
    if (!parsedType) continue;

    if (parsedType === "transfer" && ix.program === "system") return { type: "SOL Transfer", icon: "💸" };
    if (parsedType === "transfer" || parsedType === "transferChecked") return { type: "Token Transfer", icon: "💸" };
    if (parsedType === "mintTo" || parsedType === "mintToChecked") return { type: "Mint", icon: "🪙" };
    if (parsedType === "burn" || parsedType === "burnChecked") return { type: "Burn", icon: "🔥" };
    if (parsedType === "createAccount" || parsedType === "initializeAccount") return { type: "Create Account", icon: "📝" };
    if (parsedType === "initializeMint" || parsedType === "initializeMint2") return { type: "Create Token", icon: "✨" };
    if (parsedType === "closeAccount") return { type: "Close Account", icon: "❌" };
  }

  return { type: "Unknown", icon: "❓" };
};