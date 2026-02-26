import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { uploadMetadataToPinata } from "../utils/pinata";
import { Keypair, SystemProgram, Transaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, getMintLen, createInitializeMetadataPointerInstruction, createInitializeMintInstruction, TYPE_SIZE, LENGTH_SIZE, ExtensionType, getAssociatedTokenAddressSync, createAssociatedTokenAccountInstruction, createMintToInstruction } from "@solana/spl-token"
import { createInitializeInstruction, pack } from '@solana/spl-token-metadata';


const useTokenMint = () => {
  const { connection } = useConnection();
  const wallet = useWallet();

  const createToken = async (name, symbol, imageUrl, description = "", decimal = 9, supply = 1000000) => {
    try {

    if (!wallet.publicKey) {
      alert("Please connect your wallet first");
      return;
    }

    const mintKeypair = Keypair.generate();

    const offChainMetadata = {
      name,
      symbol,
      description: description || `${name} token`,
      image: imageUrl,
      attributes: [
        { trait_type: "Standard", value: "Token-2022" },
        { trait_type: "Decimals", value: decimal.toString() },
        { trait_type: "Supply", value: supply.toString() }
      ],
      properties: {
        files: [
          {
            uri: imageUrl,
            type: "image/png"
          }
        ],
        category: "fungible"
      }
    };

    console.log("Uploading metadata to Pinata...");


    const { gatewayUrl, ipfsUri } = await uploadMetadataToPinata(offChainMetadata);

    console.log("✅ Metadata uploaded!");
    console.log("Gateway URL:", gatewayUrl);
    console.log("IPFS URI:", ipfsUri);

    const onChainMetadata = {
      mint: mintKeypair.publicKey,
      updateAuthority: wallet.publicKey,
      name,
      symbol,
      uri: gatewayUrl,
      additionalMetadata: [
        ["description", description || `${name} token`],
        ["image", imageUrl],
      ]
    };

    const payer = wallet.publicKey;
    const mintLen = getMintLen([ExtensionType.MetadataPointer]);
    const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(onChainMetadata).length;
    const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    const transaction = new Transaction();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = payer;

    transaction.add(SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mintKeypair.publicKey,
      space: mintLen,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID
    }),
      createInitializeMetadataPointerInstruction(mintKeypair.publicKey, payer, mintKeypair.publicKey, TOKEN_2022_PROGRAM_ID),
      createInitializeMintInstruction(mintKeypair.publicKey, decimal, payer, null, TOKEN_2022_PROGRAM_ID),
      createInitializeInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        metadata: mintKeypair.publicKey,
        updateAuthority: payer,
        mint: mintKeypair.publicKey,
        mintAuthority: payer,
        name: name,
        symbol: symbol,
        uri: gatewayUrl,
      })
    );
    transaction.partialSign(mintKeypair);
    const signature = await wallet.sendTransaction(transaction, connection);
    console.log(`Token mint created at ${mintKeypair.publicKey.toBase58()} with signature ${signature}`);
    
    
    const associatedToken = getAssociatedTokenAddressSync(
      mintKeypair.publicKey,
      wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID,
    );

    console.log("associatedToken:",associatedToken.toBase58());

    const transaction2 = new Transaction().add(
      createAssociatedTokenAccountInstruction(
        wallet.publicKey,
        associatedToken,
        wallet.publicKey,
        mintKeypair.publicKey,
        TOKEN_2022_PROGRAM_ID,
      ),
    );

    await wallet.sendTransaction(transaction2, connection);

    const mintAmount = supply * (10 ** decimal);
    const transaction3 = new Transaction().add(
      createMintToInstruction(mintKeypair.publicKey, associatedToken, wallet.publicKey, mintAmount, [], TOKEN_2022_PROGRAM_ID)
    );

    await wallet.sendTransaction(transaction3, connection);
    return {
      mintKeypair,
      metadata: onChainMetadata,
      metadataUri: gatewayUrl,
      ipfsUri,
      payer,
      mintAmount
    };

    } catch (error) {
      console.error("Token mint preparation error:", error);
      throw error;
    }
  }

  return { createToken };
}

export default useTokenMint