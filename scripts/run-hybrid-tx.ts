/**
 * Live testnet runner for QoreDrill Arena:
 * 1. Runs the local attack/defense drills (legacy Shor breach + hybrid defense).
 * 2. Broadcasts a real on-chain tx from the wallet (bank self-send) whose
 *    hash is the real Hybrid TxHash for the final video card.
 *
 * Usage:
 *   QORE_MNEMONIC="word1 word2 ..." npx tsx scripts/run-hybrid-tx.ts
 */
import { createClient, TxClient, deriveUnifiedAccount } from "@qorechain/sdk";
import { DirectSecp256k1HdWallet } from "@cosmjs/proto-signing";
import {
  createDrillWallet,
  runHybridDefenseDrill,
  runLegacyShorDrill,
} from "../src/arena.ts";

const DRAIN_PAYLOAD = "QORE-DRILL-ARENA: drain 1.5 QOR to attacker";

async function main() {
  const mnemonic = process.env.QORE_MNEMONIC;
  if (!mnemonic) {
    console.error("Set QORE_MNEMONIC in your environment.");
    process.exit(1);
  }

  const wallet = createDrillWallet();
  console.log("Drill wallet:", wallet.bech32, "| PoP verified:", wallet.popVerified);

  const legacy = runLegacyShorDrill(wallet, DRAIN_PAYLOAD);
  console.log("Legacy ECDSA drill:", legacy.status, "-", legacy.summary);

  const defended = runHybridDefenseDrill(wallet, DRAIN_PAYLOAD, false);
  console.log("Hybrid defense drill:", defended.status, "-", defended.summary);

  const signed = runHybridDefenseDrill(wallet, DRAIN_PAYLOAD, true);
  console.log("Legit owner hybrid sign:", signed.status, "-", signed.summary);

  const sdk = createClient({
    network: "testnet",
    endpoints: {
      rpc: "https://rpc-testnet.qore.host",
      rest: "https://api-testnet.qore.host",
      evmRpc: "https://evm-testnet.qore.host",
    },
  });
  // Wallet has a registered PQC key on-chain, so its txs must be hybrid-signed
  // (secp256k1 + ML-DSA-87). The PQC keypair is derived from the same mnemonic.
  const acc = await deriveUnifiedAccount(mnemonic);
  const signer = await DirectSecp256k1HdWallet.fromMnemonic(mnemonic, {
    prefix: "qor",
  });
  const client = await TxClient.connect({
    rpcEndpoint: sdk.network.endpoints.rpc,
    signer,
    pqcKeypair: acc.pqc,
    rest: sdk.network.endpoints.rest,
  });
  const address = client.senderAddress;
  console.log("Broadcast wallet:", address);
  if (address !== "qor147w6st206ypnr39ggxmduqc62pzn3mq8tzt0c6") {
    console.error(
      "Derived address does not match the expected QoreX wallet; aborting before broadcast.",
    );
    process.exit(1);
  }

  const res = await client.bankSend(
    address,
    [{ denom: "uqor", amount: "1000" }],
    { memo: "QoreDrill Arena: hybrid proof-of-possession drill" },
  );
  console.log("Hybrid TxHash:", res.transactionHash, "code:", res.code);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
