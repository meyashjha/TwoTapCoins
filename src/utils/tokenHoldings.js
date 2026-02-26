import { PublicKey } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getTokenMetadata,
} from "@solana/spl-token";
import {
  PROGRAM_ID as METADATA_PROGRAM_ID,
  Metadata,
} from "@metaplex-foundation/mpl-token-metadata";

const TOKEN_2022_PROGRAM = TOKEN_2022_PROGRAM_ID.toBase58();

const toNumber = (value) => Number(value || 0);

const normalizeUri = (uri) => {
  if (!uri) return "";
  const value = uri.trim();
  if (value.startsWith("ipfs://")) {
    return `https://gateway.pinata.cloud/ipfs/${value.replace("ipfs://", "")}`;
  }
  return value;
};

const readJson = async (uri) => {
  const resolved = normalizeUri(uri);
  if (!resolved) return null;

  try {
    return await fetch(resolved).then((response) => response.json());
  } catch {
    return null;
  }
};

const fetchMetadataForMint = async (connection, mintAddress, program, cacheRef) => {
  if (cacheRef.current[mintAddress]) {
    return cacheRef.current[mintAddress];
  }

  try {
    const mintPubkey = new PublicKey(mintAddress);

    if (program === TOKEN_2022_PROGRAM) {
      const tokenMetadata = await getTokenMetadata(
        connection,
        mintPubkey,
        "confirmed",
        TOKEN_2022_PROGRAM_ID
      );

      if (tokenMetadata) {
        const json = await readJson(tokenMetadata.uri);
        const result = {
          name: tokenMetadata.name?.trim() || json?.name || null,
          symbol: tokenMetadata.symbol?.trim() || json?.symbol || null,
          image: json?.image || null,
        };

        cacheRef.current[mintAddress] = result;
        return result;
      }
    }

    const [metadataPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("metadata"), METADATA_PROGRAM_ID.toBuffer(), mintPubkey.toBuffer()],
      METADATA_PROGRAM_ID
    );

    const metadataAccount = await Metadata.fromAccountAddress(connection, metadataPDA);
    const json = await readJson(metadataAccount?.data?.uri);

    const result = {
      name: json?.name || metadataAccount?.data?.name?.trim() || null,
      symbol: json?.symbol || metadataAccount?.data?.symbol?.trim() || null,
      image: json?.image || null,
    };

    cacheRef.current[mintAddress] = result;
    return result;
  } catch {
    const fallback = { name: null, symbol: null, image: null };
    cacheRef.current[mintAddress] = fallback;
    return fallback;
  }
};

export const getWalletTokenHoldings = async (connection, publicKey, cacheRef, options = {}) => {
  const includeZero = options.includeZero ?? false;

  const [splAccounts, token2022Accounts] = await Promise.all([
    connection.getParsedTokenAccountsByOwner(publicKey, {
      programId: TOKEN_PROGRAM_ID,
    }),
    connection.getParsedTokenAccountsByOwner(publicKey, {
      programId: TOKEN_2022_PROGRAM_ID,
    }),
  ]);

  const combined = [...splAccounts.value, ...token2022Accounts.value];
  const grouped = new Map();

  combined.forEach((acc) => {
    const info = acc.account.data.parsed.info;
    const mint = info.mint;
    const amount = toNumber(info.tokenAmount?.uiAmountString);
    const decimals = info.tokenAmount?.decimals ?? 0;
    const program = acc.account.owner?.toBase58?.() || "Unknown";

    if (!grouped.has(mint)) {
      grouped.set(mint, {
        mint,
        amount: 0,
        decimals,
        program,
      });
    }

    grouped.get(mint).amount += amount;
  });

  const balances = [...grouped.values()].filter((token) => includeZero || token.amount > 0);

  const withMetadata = await Promise.all(
    balances.map(async (token) => {
      const metadata = await fetchMetadataForMint(connection, token.mint, token.program, cacheRef);
      return {
        ...token,
        metadata,
      };
    })
  );

  return withMetadata.sort((a, b) => b.amount - a.amount);
};

export const TOKEN_PROGRAMS = {
  TOKEN_2022_PROGRAM,
};
