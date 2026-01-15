# Allbridge Solana to Algorand USDC Bridge

This project bridges USDC from Solana to Algorand using the [Allbridge Core SDK](https://github.com/allbridge-io/allbridge-core-js-sdk).

## Prerequisites

1. **Solana Wallet** with USDC tokens
2. **Algorand Wallet** that has opted into the USDC ASA (Algorand Standard Asset)
3. **SOL** in your Solana wallet for transaction fees
4. **Node.js** v18 or higher

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your credentials:
   ```env
   # Your Solana wallet address (public key)
   SOL_ACCOUNT_ADDRESS=your_solana_public_key
   
   # Your Solana private key (base58 encoded)
   # ⚠️ NEVER share this or commit it to version control!
   SOL_PRIVATE_KEY=your_solana_private_key
   
   # Your Algorand wallet address (destination)
   ALG_ACCOUNT_ADDRESS=your_algorand_address
   
   # Amount of USDC to bridge
   BRIDGE_AMOUNT=1.0
   ```

## Usage

### Bridge USDC from Solana to Algorand

```bash
npm start
```

Or using ts-node directly:
```bash
npx ts-node src/index.ts
```

### Check Transfer Status

You can check the status of a bridge transaction by passing the Solana transaction ID:

```bash
npx ts-node src/index.ts <solana_transaction_id>
```

## How It Works

1. **Initialize SDK** - Connects to Allbridge Core API and blockchain RPCs
2. **Fetch Token Info** - Gets USDC token details for both Solana and Algorand
3. **Calculate Fees** - Estimates gas fees and expected amount to receive
4. **Build Transaction** - Creates the bridge transaction using the SDK
5. **Sign & Send** - Signs with your Solana private key and submits to Solana
6. **Monitor** - The bridge relayers will complete the transfer to Algorand

## Important Notes

### Security
- **NEVER** share your private key or commit `.env` to version control
- The `.gitignore` is configured to exclude `.env`
- Consider using a dedicated wallet with limited funds for testing

### Algorand USDC Opt-In
Before receiving USDC on Algorand, you must opt into the USDC ASA:
- USDC ASA ID on Algorand Mainnet: Check [Allbridge docs](https://docs-core.allbridge.io/) for current token address

### Transfer Times
- Cross-chain transfers typically take **10-30 minutes**
- You can track your transfer at [core.allbridge.io](https://core.allbridge.io/)

### Fees
- **Solana network fees** - Paid in SOL for the transaction
- **Bridge fees** - Calculated and shown before sending
- The SDK automatically handles fee calculation

## Troubleshooting

### "USDC token not found"
- Ensure you're connected to mainnet
- Check that Allbridge supports USDC on the chains you're using

### "Insufficient balance"
- Make sure you have enough USDC for the bridge amount
- Make sure you have enough SOL for transaction fees

### Transaction fails
- Verify your private key is correct (base58 encoded)
- Check that your Solana wallet address matches the private key
- Ensure sufficient SOL balance for fees

### USDC not appearing on Algorand
- Confirm you've opted into the USDC ASA on Algorand
- Wait at least 30 minutes for the bridge to complete
- Check the transfer status using the command above

## Resources

- [Allbridge Core SDK Documentation](https://docs-core.allbridge.io/)
- [Allbridge Core SDK GitHub](https://github.com/allbridge-io/allbridge-core-js-sdk)
- [Allbridge Explorer](https://core.allbridge.io/)
- [Solana Explorer](https://explorer.solana.com/)
- [Algorand Explorer](https://algoexplorer.io/)

## License

MIT
