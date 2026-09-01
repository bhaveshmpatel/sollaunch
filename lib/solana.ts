import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  createInitializeMintInstruction,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  getAssociatedTokenAddress,
  TOKEN_2022_PROGRAM_ID,
  ExtensionType,
  getMintLen,
  createInitializeMetadataPointerInstruction,
  TYPE_SIZE,
  LENGTH_SIZE,
  createSetAuthorityInstruction,
  AuthorityType,
  createFreezeAccountInstruction,
  createThawAccountInstruction,
} from "@solana/spl-token";
import { createInitializeInstruction, createUpdateFieldInstruction, createUpdateAuthorityInstruction, pack, type TokenMetadata } from "@solana/spl-token-metadata";

export const SOLANA_NETWORK = "devnet";
export const SOLANA_RPC_URL = "https://solana-devnet.g.alchemy.com/v2/-uYBWLBV3jMzW5IBmjOZt";

let connectionInstance: Connection | null = null;

export function getConnection(): Connection {
  if (!connectionInstance) {
    connectionInstance = new Connection(SOLANA_RPC_URL, {
      commitment: "confirmed",
      confirmTransactionInitialTimeout: 60000,
    });
  }
  return connectionInstance;
}

export function getExplorerUrl(address: string, type: "token" | "tx" | "address" = "token"): string {
  const baseUrl = "https://solscan.io";
  const cluster = "devnet";

  switch (type) {
    case "token":
      return `${baseUrl}/token/${address}?cluster=${cluster}`;
    case "tx":
      return `${baseUrl}/tx/${address}?cluster=${cluster}`;
    case "address":
      return `${baseUrl}/account/${address}?cluster=${cluster}`;
    default:
      return `${baseUrl}/token/${address}?cluster=${cluster}`;
  }
}

/**
 * Robust send-and-confirm that works around Solana's aggressive mempool drops.
 *
 * Strategy:
 *  1. Send with skipPreflight=true so the transaction enters the validator ASAP
 *     without the extra round-trip of preflight simulation.
 *  2. Every 2 seconds re-broadcast the SAME serialized bytes to keep the tx
 *     visible to validators (mempool entries expire after ~20 seconds of inactivity).
 *  3. Poll getSignatureStatus every 2 seconds instead of using confirmTransaction's
 *     passive WebSocket listener (which can miss events on RPC node failover).
 *  4. Stop once: confirmed/finalized, or tx errored on-chain, or lastValidBlockHeight
 *     has been exceeded (expiry).
 */
async function sendAndConfirmWithRetry(
  connection: Connection,
  rawTransaction: Buffer | Uint8Array,
  blockhash: string,
  lastValidBlockHeight: number,
): Promise<string> {
  // Initial send
  const signature = await connection.sendRawTransaction(rawTransaction, {
    skipPreflight: true,   // skip preflight — submit to validator immediately
    maxRetries: 0,         // we handle retries manually below
  });
  console.log("Transaction sent, signature:", signature);

  const POLL_INTERVAL_MS = 2000;
  const startTime = Date.now();
  const MAX_WAIT_MS = 90_000; // 90 second hard cap

  while (Date.now() - startTime < MAX_WAIT_MS) {
    // Check if the blockhash is still alive
    const currentBlockHeight = await connection.getBlockHeight("confirmed");
    if (currentBlockHeight > lastValidBlockHeight) {
      throw new Error(
        `Transaction expired: block height exceeded. ` +
        `currentHeight=${currentBlockHeight}, lastValidHeight=${lastValidBlockHeight}. ` +
        `This can happen on congested networks — please try again.`
      );
    }

    // Poll the transaction status
    const statusResult = await connection.getSignatureStatus(signature, {
      searchTransactionHistory: false,
    });
    const status = statusResult?.value;

    if (status) {
      // On-chain error
      if (status.err) {
        throw new Error(`Transaction failed on-chain: ${JSON.stringify(status.err)}`);
      }
      // Confirmed or finalized → success
      if (status.confirmationStatus === "confirmed" || status.confirmationStatus === "finalized") {
        console.log(`Transaction confirmed (${status.confirmationStatus})!`);
        return signature;
      }
    }

    // Re-broadcast to keep the transaction alive in the mempool
    try {
      await connection.sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 0,
      });
    } catch {
      // Re-broadcast errors (e.g. "already processed") are expected and safe to ignore
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error("Transaction confirmation timed out after 90 seconds. Please try again.");
}

export interface CreateTokenParams {
  name: string;
  symbol: string;
  description: string;
  image: string | null;
  decimals: number;
  totalSupply: string;
  isMutable: boolean;
  hasMint: boolean;
  hasFreeze: boolean;
  walletPublicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export interface CreateTokenResult {
  success: boolean;
  mintAddress?: string;
  tokenAccount?: string;
  signature?: string;
  error?: string;
}

export async function createToken(params: CreateTokenParams): Promise<CreateTokenResult> {
  const { name, symbol, description, image, decimals, totalSupply, isMutable, hasMint, hasFreeze, walletPublicKey, signTransaction } = params;

  console.log("createToken called with params:", { name, symbol, decimals, totalSupply });

  try {
    const connection = getConnection();

    // Generate a new keypair for the mint
    const mintKeypair = Keypair.generate();
    const mintPublicKey = mintKeypair.publicKey;
    console.log("Generated mint public key:", mintPublicKey.toBase58());

    // Sanitize image URI
    let tokenUri = image || "";
    if (tokenUri.startsWith("data:") && tokenUri.length > 200) {
      console.warn("Image Data URL is too long for on-chain storage (limit < 200 chars). Using placeholder.");
      // Ideally, you would upload the image to IPFS/Arweave here and use the resulting URL.
      // For now, we prevent the crash/hang by using a placeholder or empty string.
      tokenUri = "";
    }

    // Create metadata for Token-2022
    const metadata: TokenMetadata = {
      mint: mintPublicKey,
      name: name,
      symbol: symbol,
      uri: tokenUri,
      additionalMetadata: description ? [["description", description]] : [],
    };

    // Calculate space needed for base mint and metadata pointer
    const mintLen = getMintLen([ExtensionType.MetadataPointer]);

    // Calculate final size with TokenMetadata extension
    const metadataExtension = TYPE_SIZE + LENGTH_SIZE;
    const metadataLen = pack(metadata).length;
    const finalMintLen = mintLen + metadataExtension + metadataLen;

    // Run all async preparation calls in parallel to minimize time before blockhash fetch
    console.log("Preparing transaction data...");
    const [lamports, finalLamports, associatedTokenAccount] = await Promise.all([
      connection.getMinimumBalanceForRentExemption(mintLen),
      connection.getMinimumBalanceForRentExemption(finalMintLen),
      getAssociatedTokenAddress(mintPublicKey, walletPublicKey, false, TOKEN_2022_PROGRAM_ID),
    ]);
    const extraLamports = finalLamports - lamports;
    console.log("Associated token account address:", associatedTokenAccount.toBase58());

    // Calculate the total supply with decimals
    const supplyBigInt = BigInt(totalSupply) * BigInt(10 ** decimals);

    // Build the transaction (all synchronous from here)
    const transaction = new Transaction();

    // 1. Create mint account with STRICT space for base + pointers
    transaction.add(
      SystemProgram.createAccount({
        fromPubkey: walletPublicKey,
        newAccountPubkey: mintPublicKey,
        space: mintLen,
        lamports,
        programId: TOKEN_2022_PROGRAM_ID,
      }),
    );

    // 2. Initialize metadata pointer (points to the mint itself)
    transaction.add(
      createInitializeMetadataPointerInstruction(
        mintPublicKey,
        walletPublicKey, // authority
        mintPublicKey,   // metadata address (self-referencing for embedded metadata)
        TOKEN_2022_PROGRAM_ID,
      ),
    );

    // 3. Initialize the mint with Token-2022
    transaction.add(
      createInitializeMintInstruction(
        mintPublicKey,
        decimals,
        walletPublicKey,                        // mint authority
        hasFreeze ? walletPublicKey : null,      // freeze authority
        TOKEN_2022_PROGRAM_ID,
      ),
    );

    // 4. Transfer the extra lamports for the metadata expansion (realloc)
    if (extraLamports > 0) {
      transaction.add(
        SystemProgram.transfer({
          fromPubkey: walletPublicKey,
          toPubkey: mintPublicKey,
          lamports: extraLamports,
        })
      );
    }

    // 5. Initialize token metadata
    transaction.add(
      createInitializeInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        mint: mintPublicKey,
        metadata: mintPublicKey,
        name: metadata.name,
        symbol: metadata.symbol,
        uri: metadata.uri,
        mintAuthority: walletPublicKey,
        updateAuthority: walletPublicKey,
      }),
    );

    // If not mutable, revoke update authority immediately
    if (!isMutable) {
      transaction.add(
        createUpdateAuthorityInstruction({
          programId: TOKEN_2022_PROGRAM_ID,
          metadata: mintPublicKey,
          oldAuthority: walletPublicKey,
          newAuthority: null,
        }),
      );
    }

    // 6. Add description as additional metadata field if present
    if (description) {
      transaction.add(
        createUpdateFieldInstruction({
          programId: TOKEN_2022_PROGRAM_ID,
          metadata: mintPublicKey,
          updateAuthority: walletPublicKey,
          field: "description",
          value: description,
        }),
      );
    }

    // 7. Create associated token account
    transaction.add(
      createAssociatedTokenAccountInstruction(
        walletPublicKey,        // payer
        associatedTokenAccount, // associated token account
        walletPublicKey,        // owner
        mintPublicKey,          // mint
        TOKEN_2022_PROGRAM_ID,
      ),
    );

    // 8. Mint tokens to the associated token account
    transaction.add(
      createMintToInstruction(
        mintPublicKey,          // mint
        associatedTokenAccount, // destination
        walletPublicKey,        // authority
        supplyBigInt,           // amount
        [],
        TOKEN_2022_PROGRAM_ID,
      ),
    );

    // 9. Revoke mint authority if user doesn't want to retain it
    if (!hasMint) {
      transaction.add(createSetAuthorityInstruction(mintPublicKey, walletPublicKey, AuthorityType.MintTokens, null, [], TOKEN_2022_PROGRAM_ID));
    }

    // Fetch blockhash as LATE as possible (right before signing) to maximise the validity window.
    console.log("Getting latest blockhash...");
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    // Partially sign with the mint keypair FIRST (before wallet signs).
    // The wallet's signTransaction finalises the signature over the current tx bytes,
    // so mintKeypair must sign first, then the wallet completes the multi-sig.
    console.log("Partially signing with mint keypair...");
    transaction.partialSign(mintKeypair);

    // Now request the wallet to complete the multi-sig
    console.log("Requesting wallet signature...");
    let signedTransaction;
    try {
      signedTransaction = await signTransaction(transaction);
    } catch (signError) {
      console.error("Signing failed:", signError);
      throw new Error("Transaction signing rejected or failed");
    }

    // Send with aggressive retry / re-broadcast loop (fixes "block height exceeded" errors)
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return {
      success: true,
      mintAddress: mintPublicKey.toBase58(),
      tokenAccount: associatedTokenAccount.toBase58(),
      signature,
    };
  } catch (error: any) {
    console.error("[v0] Token creation error:", error);
    return {
      success: false,
      error: error?.message || "Failed to create token",
    };
  }
}

export interface MintMoreParams {
  mintAddress: string;
  amount: string;
  decimals: number;
  walletPublicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export async function mintMoreTokens(params: MintMoreParams): Promise<{ success: boolean; signature?: string; error?: string }> {
  const { mintAddress, amount, decimals, walletPublicKey, signTransaction } = params;

  try {
    const connection = getConnection();
    const mintPublicKey = new PublicKey(mintAddress);

    const associatedTokenAccount = await getAssociatedTokenAddress(mintPublicKey, walletPublicKey, false, TOKEN_2022_PROGRAM_ID);

    const supplyBigInt = BigInt(amount) * BigInt(10 ** decimals);

    const transaction = new Transaction();
    transaction.add(createMintToInstruction(mintPublicKey, associatedTokenAccount, walletPublicKey, supplyBigInt, [], TOKEN_2022_PROGRAM_ID));

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    const signedTransaction = await signTransaction(transaction);
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return { success: true, signature };
  } catch (error: any) {
    console.error("[v0] Mint more error:", error);
    return { success: false, error: error?.message || "Failed to mint tokens" };
  }
}

export interface FreezeParams {
  mintAddress: string;
  targetWallet: string;
  walletPublicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export async function freezeTokenAccount(params: FreezeParams): Promise<{ success: boolean; signature?: string; error?: string }> {
  const { mintAddress, targetWallet, walletPublicKey, signTransaction } = params;

  try {
    const connection = getConnection();
    const mintPublicKey = new PublicKey(mintAddress);
    const targetPublicKey = new PublicKey(targetWallet);

    const tokenAccount = await getAssociatedTokenAddress(mintPublicKey, targetPublicKey, false, TOKEN_2022_PROGRAM_ID);

    const transaction = new Transaction();
    transaction.add(createFreezeAccountInstruction(tokenAccount, mintPublicKey, walletPublicKey, [], TOKEN_2022_PROGRAM_ID));

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    const signedTransaction = await signTransaction(transaction);
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return { success: true, signature };
  } catch (error: any) {
    console.error("[v0] Freeze error:", error);
    return { success: false, error: error?.message || "Failed to freeze account" };
  }
}

export async function thawTokenAccount(params: FreezeParams): Promise<{ success: boolean; signature?: string; error?: string }> {
  const { mintAddress, targetWallet, walletPublicKey, signTransaction } = params;

  try {
    const connection = getConnection();
    const mintPublicKey = new PublicKey(mintAddress);
    const targetPublicKey = new PublicKey(targetWallet);

    const tokenAccount = await getAssociatedTokenAddress(mintPublicKey, targetPublicKey, false, TOKEN_2022_PROGRAM_ID);

    const transaction = new Transaction();
    transaction.add(createThawAccountInstruction(tokenAccount, mintPublicKey, walletPublicKey, [], TOKEN_2022_PROGRAM_ID));

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    const signedTransaction = await signTransaction(transaction);
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return { success: true, signature };
  } catch (error: any) {
    console.error("[v0] Thaw error:", error);
    return { success: false, error: error?.message || "Failed to thaw account" };
  }
}

export interface UpdateMetadataParams {
  mintAddress: string;
  field: string;
  value: string;
  walletPublicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export async function updateTokenMetadata(params: UpdateMetadataParams): Promise<{ success: boolean; signature?: string; error?: string }> {
  const { mintAddress, field, value, walletPublicKey, signTransaction } = params;

  try {
    const connection = getConnection();
    const mintPublicKey = new PublicKey(mintAddress);

    const transaction = new Transaction();
    transaction.add(
      createUpdateFieldInstruction({
        programId: TOKEN_2022_PROGRAM_ID,
        metadata: mintPublicKey,
        updateAuthority: walletPublicKey,
        field: field,
        value: value,
      }),
    );

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    const signedTransaction = await signTransaction(transaction);
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return { success: true, signature };
  } catch (error: any) {
    console.error("[v0] Update metadata error:", error);
    return { success: false, error: error?.message || "Failed to update metadata" };
  }
}

export interface RevokeAuthorityParams {
  mintAddress: string;
  authorityType: "mint" | "freeze";
  walletPublicKey: PublicKey;
  signTransaction: (transaction: Transaction) => Promise<Transaction>;
}

export async function revokeAuthority(params: RevokeAuthorityParams): Promise<{ success: boolean; signature?: string; error?: string }> {
  const { mintAddress, authorityType, walletPublicKey, signTransaction } = params;

  try {
    const connection = getConnection();
    const mintPublicKey = new PublicKey(mintAddress);

    const transaction = new Transaction();
    transaction.add(createSetAuthorityInstruction(mintPublicKey, walletPublicKey, authorityType === "mint" ? AuthorityType.MintTokens : AuthorityType.FreezeAccount, null, [], TOKEN_2022_PROGRAM_ID));

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = walletPublicKey;

    const signedTransaction = await signTransaction(transaction);
    const rawTransaction = signedTransaction.serialize();
    const signature = await sendAndConfirmWithRetry(connection, rawTransaction, blockhash, lastValidBlockHeight);

    return { success: true, signature };
  } catch (error: any) {
    console.error("[v0] Revoke authority error:", error);
    return { success: false, error: error?.message || "Failed to revoke authority" };
  }
}

export async function getBalance(publicKey: string): Promise<number> {
  try {
    const connection = getConnection();
    const balance = await connection.getBalance(new PublicKey(publicKey));
    return balance / 1_000_000_000;
  } catch (error) {
    console.error("[v0] Error fetching balance:", error);
    return 0;
  }
}

export async function requestAirdrop(publicKey: string, amount = 1): Promise<boolean> {
  try {
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");
    const signature = await connection.requestAirdrop(new PublicKey(publicKey), amount * 1_000_000_000);

    // Poll for confirmation
    const start = Date.now();
    while (Date.now() - start < 60_000) {
      const status = await connection.getSignatureStatus(signature, { searchTransactionHistory: false });
      if (status?.value?.confirmationStatus === "confirmed" || status?.value?.confirmationStatus === "finalized") {
        return true;
      }
      if (status?.value?.err) throw new Error("Airdrop transaction failed on-chain");
      await new Promise(r => setTimeout(r, 2000));
    }
    return false;
  } catch (error) {
    console.error("[v0] Airdrop error:", error);
    return false;
  }
}
