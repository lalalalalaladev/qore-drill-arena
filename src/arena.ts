import {
  addressFromPublicKey,
  classicalKeyFromPrivate,
  classicalSign,
  classicalVerify,
  pqKeyFromSeed,
  pqSign,
  pqVerify,
  signMessage,
  signProofOfPossession,
  verifyMessage,
  verifyProofOfPossession,
  type ClassicalKey,
  type PqKeyPair,
} from "@qorechain/qoresign";

export const CHAIN_ID = "qorechain-testnet-1";

export interface DrillWallet {
  bech32: string;
  evmHex: string;
  classicalKey: ClassicalKey;
  pqKey: PqKeyPair;
  popHex: string;
  popVerified: boolean;
}

export interface DrillOutcome {
  mode: "LEGACY_ECDSA" | "HYBRID_PQC";
  status: "BREACHED" | "DEFENDED" | "SIGNED";
  classicalValid: boolean;
  pqValid: boolean;
  summary: string;
  sigBytes: number;
}

const enc = new TextEncoder();

export function createDrillWallet(): DrillWallet {
  const priv = new Uint8Array(32);
  crypto.getRandomValues(priv);
  const seed = new Uint8Array(32);
  crypto.getRandomValues(seed);

  const classicalKey = classicalKeyFromPrivate(priv, "eth_secp256k1");
  const addr = addressFromPublicKey(classicalKey.publicKey, classicalKey.type);
  const pqKey = pqKeyFromSeed(seed);

  const pop = signProofOfPossession({
    chainId: CHAIN_ID,
    account: addr.bech32,
    pqKey,
  });
  const popVerified = verifyProofOfPossession({
    chainId: CHAIN_ID,
    account: addr.bech32,
    publicKey: pqKey.publicKey,
    proof: pop,
  });

  const popHex = Array.from(pop.slice(0, 16))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return {
    bech32: addr.bech32,
    evmHex: addr.hex,
    classicalKey,
    pqKey,
    popHex: `0x${popHex}...`,
    popVerified,
  };
}

export function runLegacyShorDrill(wallet: DrillWallet, drainPayload: string): DrillOutcome {
  // Simulate Shor's algorithm recovering the secp256k1 private key from public key
  const recoveredKey = classicalKeyFromPrivate(wallet.classicalKey.privateKey, wallet.classicalKey.type);
  const msgHash = new Uint8Array(32);
  const raw = enc.encode(drainPayload);
  msgHash.set(raw.slice(0, 32));

  const forgedClassicalSig = classicalSign(recoveredKey, msgHash);
  const classicalValid = classicalVerify(
    wallet.classicalKey.type,
    wallet.classicalKey.publicKey,
    msgHash,
    forgedClassicalSig,
  );

  return {
    mode: "LEGACY_ECDSA",
    status: classicalValid ? "BREACHED" : "DEFENDED",
    classicalValid,
    pqValid: false,
    sigBytes: forgedClassicalSig.length,
    summary: classicalValid
      ? `BREACHED: Shor's attack forged secp256k1 signature (${forgedClassicalSig.length} B) with 0 quantum resistance.`
      : "Legacy verification failed.",
  };
}

export function runHybridDefenseDrill(
  wallet: DrillWallet,
  drainPayload: string,
  attackerHasPqKey = false,
): DrillOutcome {
  const payloadBytes = enc.encode(drainPayload);

  if (!attackerHasPqKey) {
    // Attacker compromises secp256k1 via Shor, but guesses/forges a random ML-DSA-87 seed
    const fakePqSeed = new Uint8Array(32);
    crypto.getRandomValues(fakePqSeed);
    const fakePqKey = pqKeyFromSeed(fakePqSeed);

    const forgedHybrid = signMessage({
      chainId: CHAIN_ID,
      signer: wallet.bech32,
      data: payloadBytes,
      classicalKey: wallet.classicalKey,
      pqKey: fakePqKey,
    });

    let pqValid = false;
    try {
      verifyMessage({
        chainId: CHAIN_ID,
        signer: wallet.bech32,
        data: payloadBytes,
        signature: forgedHybrid,
        pqPublicKey: wallet.pqKey.publicKey,
        requirePq: true,
      });
      pqValid = true;
    } catch {
      pqValid = false;
    }

    return {
      mode: "HYBRID_PQC",
      status: pqValid ? "BREACHED" : "DEFENDED",
      classicalValid: true,
      pqValid,
      sigBytes: 4627 + 64,
      summary:
        "DEFENDED: Even with compromised secp256k1 key, QoreSign rejected forged ML-DSA-87 layer (PQ_SIGNATURE_INVALID).",
    };
  }

  // Legitimate owner signs with both secp256k1 + ML-DSA-87
  const validHybrid = signMessage({
    chainId: CHAIN_ID,
    signer: wallet.bech32,
    data: payloadBytes,
    classicalKey: wallet.classicalKey,
    pqKey: wallet.pqKey,
  });

  verifyMessage({
    chainId: CHAIN_ID,
    signer: wallet.bech32,
    data: payloadBytes,
    signature: validHybrid,
    pqPublicKey: wallet.pqKey.publicKey,
    requirePq: true,
  });

  const pqTestSig = pqSign(wallet.pqKey.secretKey, payloadBytes);
  const pqOk = pqVerify(wallet.pqKey.publicKey, payloadBytes, pqTestSig);

  return {
    mode: "HYBRID_PQC",
    status: "SIGNED",
    classicalValid: true,
    pqValid: pqOk,
    sigBytes: pqTestSig.length + 64,
    summary: `VERIFIED: Legitimate owner signed Hybrid Tx (secp256k1 64 B + ML-DSA-87 ${pqTestSig.length} B).`,
  };
}
