import { Keypair, SystemProgram, Transaction, Connection, clusterApiUrl } from "@solana/web3.js";
import { getMintLen, ExtensionType, createInitializeMetadataPointerInstruction, createInitializeMintInstruction, TOKEN_2022_PROGRAM_ID, TYPE_SIZE, LENGTH_SIZE } from "@solana/spl-token";
import { pack, createInitializeInstruction } from "@solana/spl-token-metadata";

(async () => {
    const connection = new Connection(clusterApiUrl("devnet"));
    const payer = Keypair.generate();
    // we just want to see if `getMintLen` throws or if simulation fails!
    const mint = Keypair.generate();
    
    // a basic metadata struct
    const meta = {
        updateAuthority: payer.publicKey,
        mint: mint.publicKey,
        name: "Test",
        symbol: "TST",
        uri: "https://test.com",
        additionalMetadata: []
    };
    const extensionLen = TYPE_SIZE + LENGTH_SIZE + pack(meta).length;
    const mintLen = getMintLen([ExtensionType.MetadataPointer]) + extensionLen;
    // same calculation! 
    console.log("mintLen calculated: ", mintLen);
})();
