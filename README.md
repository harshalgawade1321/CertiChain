# CertiChain — Blockchain-Based Certificate Verification System

A web app where an institution registers academic certificates on the **Ethereum Sepolia testnet** and anyone can verify them by certificate ID. Built with Solidity, Remix, MetaMask and Ethers.js v6 — no build step, no npm.

> Engineering college mini project. Testnet only. Not for real student data.

## Features
- Issue a certificate (owner wallet only), approved through MetaMask
- Verify a certificate by ID — free, read-only, no wallet transaction
- Shows student, course, issue date, issuer address and Active/Revoked status
- "Certificate not found" for unknown IDs
- Wallet connect, Sepolia network enforcement, account/network change handling
- Clear error messages (rejected request, no test ETH, wrong network, wrong contract address)
- Contract also supports revocation (`revokeCertificate`), duplicate-ID prevention and a certificate counter

## Project structure
```
CertiChain/
├── index.html                          # page layout
├── style.css                           # styling
├── app.js                              # wallet + contract logic (edit contractAddress here)
├── contracts/CertificateVerification.sol
├── README.md
├── LICENSE
└── .gitignore
```

## Tech stack
Solidity ^0.8.20 · Remix IDE · MetaMask · Ethereum Sepolia · Ethers.js 6.13.5 (CDN) · HTML/CSS/JavaScript · Python `http.server`

## How it works
1. The issuer deploys the contract from Remix; the deployer becomes `owner`.
2. The owner submits a certificate → MetaMask approval → stored on-chain, `CertificateIssued` emitted.
3. A verifier enters the ID → `verifyCertificate` runs as a read-only call.

## Smart contract
| Function | Purpose |
|---|---|
| `issueCertificate(id, name, course, issueDate)` | Owner only. Registers a certificate; rejects empty fields and duplicate IDs. |
| `revokeCertificate(id)` | Owner only. Marks a certificate revoked (record stays on-chain). |
| `verifyCertificate(id)` | View. Returns name, course, date, issuer, `exists`, `revoked`. |
| `isOwner(address)`, `owner()` | Ownership checks. |
| `totalCertificates()` | Number of registered certificates. |

`contracts/CertificateVerification.sol` is a reference implementation matching the ABI in `app.js`. If you deploy a different contract, update `contractABI` to match.

## Setup

**Safety:** never share your MetaMask recovery phrase or private key, and use a wallet that holds only test ETH.

1. Install MetaMask, create a wallet, enable *Show test networks*, select **Sepolia**.
2. Get free Sepolia ETH from a faucet (e.g. Google Cloud Web3 Sepolia faucet).
3. Open https://remix.ethereum.org, create `CertificateVerification.sol`, paste the contract, compile (0.8.20+).
4. *Deploy & Run Transactions* → Environment **Browser Extension – MetaMask** → *Deploy* → confirm.
5. Copy the **contract address** from *Deployed Contracts*. This is **not** your wallet address. Check it on `https://sepolia.etherscan.io/address/<address>` — a contract shows a "Contract" tab.
6. Open `app.js` and set:
   ```js
   const contractAddress = "0xYourContractAddress";
   ```
7. Run locally:
   ```bash
   python -m http.server 8000
   ```
   Open http://localhost:8000, click **Connect MetaMask**.

## Usage
- **Issue:** connect the deployer wallet, fill the three fields, click *Issue Certificate*, approve in MetaMask.
- **Verify:** enter the certificate ID and click *Verify Certificate*.
- **Revoke:** call `revokeCertificate` from Remix's *Deployed Contracts* panel (the web UI does not have a revoke button yet).

## Manual test checklist
| Test | Expected |
|---|---|
| Issue with owner wallet | MetaMask prompt, success message |
| Verify issued ID | Shows "Certificate Verified" with details |
| Verify unknown ID | "Certificate not found" |
| Issue same ID twice | Transaction rejected |
| Issue with non-owner wallet | Blocked with a message |
| Revoke, then verify | Shows "Certificate Revoked" |
| No MetaMask / wrong network | Clear error message |
| Wallet with 0 Sepolia ETH | "Not enough Sepolia ETH" |

These are for you to run; results are not included here.

## Security and privacy
- No private keys or secrets in the frontend; signing happens in MetaMask.
- Certificate data is **publicly readable** on the blockchain.
- A "Verified" result proves a record was registered by that issuer wallet, not that the wallet belongs to a real institution.
- Production idea: store only a hash of each certificate on-chain and keep personal data off-chain (database or IPFS).

## Limitations
Single owner, personal data on-chain, no revoke button in the UI, no automated contract tests, testnet only.

## Future scope
Multiple issuers, hash-only storage, PDF upload and hashing, QR verification, revoke UI, Hardhat tests.

## License
MIT — see `LICENSE`.
