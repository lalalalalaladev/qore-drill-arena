# QoreDrill Arena

**Interactive ECDSA Shor's Attack vs. ML-DSA-87 Hybrid Defense Simulator** built for the **Quantum Pass** track on QoreChain.

## What It Demonstrates
1. **Legacy ECDSA Breach**: Simulates Shor's algorithm recovering a `secp256k1` private key and forging a valid classical signature.
2. **ML-DSA-87 Hybrid Defense**: Demonstrates that even when `secp256k1` is compromised, QoreChain's `verifyMessage(..., requirePq: true)` rejects transactions without a valid 4,627-byte FIPS 204 `ML-DSA-87` signature.
3. **Proof-of-Possession (`qorechain-pqc-pop-v1`)**: Generates and verifies v2 PoP proofs for newly created `qor1...` accounts.

## Quickstart
```bash
npm install
npm test
npm run build
npm run dev
```

## Author & Testnet Identity
- **GitHub**: `@lalalalalaladev`
- **QoreChain Testnet Wallet**: `qor147w6st206ypnr39ggxmduqc62pzn3mq8tzt0c6`

## License
MIT
