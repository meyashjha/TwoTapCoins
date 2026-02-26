# TwoTapCoins

AI Solana token launchpad focused on smart minting and transaction parsing, built with React + Vite.

## Features

- AI-powered minting: Uses AI-assisted inputs to generate token metadata quickly and reduce manual setup.
- Transaction parsing: Interprets and classifies on-chain token activity for clearer wallet and token history.
- IPFS support: Stores token metadata/assets on Pinata-backed IPFS for decentralized access.

## Run locally

1. Install dependencies: `npm install`
2. Start dev server: `npm run dev`

## Environment

Create a `.env` file with:

- `VITE_SOLANA_DEVNET_RPC`
- `VITE_SOLANA_MAINNET_RPC`
- `VITE_PINATA_API_KEY`
- `VITE_PINATA_API_SECRET`
- `VITE_PINATA_JWT`
