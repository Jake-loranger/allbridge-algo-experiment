import {
    AllbridgeCoreSdk,
    ChainSymbol,
    Messenger,
    nodeRpcUrlsDefault,
    RawBridgeSolanaTransaction,
} from "@allbridge/bridge-core-sdk";
import * as solanaWeb3 from "@solana/web3.js";
import bs58 from "bs58";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

/**
 * Helper function to get environment variable or throw error
 */
function getEnvVar(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Environment variable ${name} is required but not set`);
    }
    return value;
}

/**
 * Helper function to ensure a value is not undefined/null
 */
function ensure<T>(value: T | undefined | null, message?: string): T {
    if (value === undefined || value === null) {
        throw new Error(message || "Value is undefined or null");
    }
    return value;
}

/**
 * Bridges USDC from Solana to Algorand using Allbridge Core SDK
 */
async function bridgeSolanaToAlgorand(): Promise<void> {
    console.log("=".repeat(60));
    console.log("Allbridge: Solana USDC → Algorand USDC Bridge");
    console.log("=".repeat(60));

    // Get configuration from environment
    const solanaAddress = getEnvVar("SOL_ACCOUNT_ADDRESS");
    const solanaPrivateKey = getEnvVar("SOL_PRIVATE_KEY");
    const algorandAddress = getEnvVar("ALG_ACCOUNT_ADDRESS");
    const bridgeAmount = process.env.BRIDGE_AMOUNT || "1.0";

    // Optional custom RPC URLs
    const solRpcUrl = process.env.SOL_RPC_URL;
    const algRpcUrl = process.env.ALG_RPC_URL;

    console.log("\n📋 Configuration:");
    console.log(`   Source (Solana): ${solanaAddress}`);
    console.log(`   Destination (Algorand): ${algorandAddress}`);
    console.log(`   Amount: ${bridgeAmount} USDC`);

    // Initialize SDK with RPC URLs
    const rpcConfig = {
        ...nodeRpcUrlsDefault,
        ...(solRpcUrl && { SOL: solRpcUrl }),
        ...(algRpcUrl && { ALG: algRpcUrl }),
    };

    const sdk = new AllbridgeCoreSdk(rpcConfig);

    console.log("\n🔍 Fetching chain details...");
    const chains = await sdk.chainDetailsMap();

    // Get source token (USDC on Solana)
    const sourceChain = chains[ChainSymbol.SOL];
    const sourceToken = ensure(
        sourceChain.tokens.find((token) => token.symbol === "USDC"),
        "USDC token not found on Solana"
    );
    console.log(`   ✓ Found Solana USDC token: ${sourceToken.tokenAddress}`);

    // Get destination token (USDC on Algorand)
    const destinationChain = chains[ChainSymbol.ALG];
    const destinationToken = ensure(
        destinationChain.tokens.find((token) => token.symbol === "USDC"),
        "USDC token not found on Algorand"
    );
    console.log(`   ✓ Found Algorand USDC token: ${destinationToken.tokenAddress}`);

    // Get gas fee estimate
    console.log("\n💰 Calculating fees...");
    const gasFeeOptions = await sdk.getGasFeeOptions(
        sourceToken,
        destinationToken,
        Messenger.ALLBRIDGE
    );
    console.log(`   Gas fee (native): ${gasFeeOptions.native.float} SOL`);
    if (gasFeeOptions.stablecoin) {
        console.log(`   Gas fee (stablecoin): ${gasFeeOptions.stablecoin.float} USDC`);
    }

    // Calculate expected amount to receive
    const amountToReceive = await sdk.getAmountToBeReceived(
        bridgeAmount,
        sourceToken,
        destinationToken
    );
    console.log(`   Expected to receive: ~${amountToReceive} USDC on Algorand`);

    // Get average transfer time
    const transferTime = sdk.getAverageTransferTime(
        sourceToken,
        destinationToken,
        Messenger.ALLBRIDGE
    );
    if (transferTime !== null) {
        console.log(`   Estimated transfer time: ~${Math.round(transferTime / 60000)} minutes`);
    } else {
        console.log(`   Estimated transfer time: Not available`);
    }

    // Build the bridge transaction
    console.log("\n🔨 Building bridge transaction...");
    const rawTransaction = (await sdk.bridge.rawTxBuilder.send({
        amount: bridgeAmount,
        fromAccountAddress: solanaAddress,
        toAccountAddress: algorandAddress,
        sourceToken: sourceToken,
        destinationToken: destinationToken,
        messenger: Messenger.ALLBRIDGE,
    })) as RawBridgeSolanaTransaction;
    console.log("   ✓ Transaction built successfully");

    // Sign the transaction
    console.log("\n✍️  Signing transaction...");
    const keypair = solanaWeb3.Keypair.fromSecretKey(bs58.decode(solanaPrivateKey));
    rawTransaction.sign([keypair]);
    console.log("   ✓ Transaction signed");

    // Send the transaction
    console.log("\n📤 Sending transaction to Solana...");
    const connection = new solanaWeb3.Connection(
        solRpcUrl || ensure(nodeRpcUrlsDefault.SOL),
        "confirmed"
    );

    const txId = await connection.sendTransaction(rawTransaction);
    console.log(`   ✓ Transaction sent!`);
    console.log(`   📝 Transaction ID: ${txId}`);
    console.log(`   🔗 Explorer: https://explorer.solana.com/tx/${txId}`);

    // Wait for confirmation
    console.log("\n⏳ Waiting for transaction confirmation...");
    const confirmation = await connection.confirmTransaction(txId, "confirmed");

    if (confirmation.value.err) {
        throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
    }
    console.log("   ✓ Transaction confirmed on Solana!");

    // Monitor transfer status
    console.log("\n🔄 Monitoring bridge transfer status...");
    console.log("   Note: Cross-chain transfers typically take 10-30 minutes to complete.");

    // Initial status check
    try {
        const status = await sdk.getTransferStatus(ChainSymbol.SOL, txId);
        console.log(`   Current status: ${JSON.stringify(status, null, 2)}`);
    } catch (error) {
        console.log("   Status not yet available (this is normal for new transactions)");
    }

    console.log("\n" + "=".repeat(60));
    console.log("🎉 Bridge transaction initiated successfully!");
    console.log("=".repeat(60));
    console.log("\n📋 Summary:");
    console.log(`   • Sent: ${bridgeAmount} USDC from Solana`);
    console.log(`   • Destination: ${algorandAddress} (Algorand)`);
    console.log(`   • Expected to receive: ~${amountToReceive} USDC`);
    console.log(`   • Solana TX: ${txId}`);
    console.log("\n💡 Tips:");
    console.log("   • Check your Algorand wallet in 10-30 minutes");
    console.log("   • You can track the transfer at: https://core.allbridge.io/");
    console.log("   • Make sure you have opted into the USDC ASA on Algorand");
}

/**
 * Check the status of a bridge transfer
 */
async function checkTransferStatus(txId: string): Promise<void> {
    const sdk = new AllbridgeCoreSdk(nodeRpcUrlsDefault);

    console.log(`\n🔍 Checking transfer status for: ${txId}`);

    try {
        const status = await sdk.getTransferStatus(ChainSymbol.SOL, txId);
        console.log("Transfer Status:", JSON.stringify(status, null, 2));
    } catch (error) {
        console.log("Could not fetch transfer status. The transaction may still be processing.");
        if (error instanceof Error) {
            console.log("Error:", error.message);
        }
    }
}

// Main execution
async function main(): Promise<void> {
    try {
        // Check if we're just checking status
        const checkTxId = process.argv[2];
        if (checkTxId) {
            await checkTransferStatus(checkTxId);
        } else {
            await bridgeSolanaToAlgorand();
        }
    } catch (error) {
        console.error("\n❌ Error:", error instanceof Error ? error.message : error);
        process.exit(1);
    }
}

main();
