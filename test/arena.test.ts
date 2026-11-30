import { describe, expect, it } from "vitest";
import {
  createDrillWallet,
  runHybridDefenseDrill,
  runLegacyShorDrill,
} from "../src/arena";

describe("QoreDrill Arena — Quantum Attack vs ML-DSA-87 Defense", () => {
  it("creates wallet with valid Proof-of-Possession (qorechain-pqc-pop-v1)", () => {
    const wallet = createDrillWallet();
    expect(wallet.bech32.startsWith("qor1")).toBe(true);
    expect(wallet.popVerified).toBe(true);
  });

  it("demonstrates legacy ECDSA breach under Shor key recovery", () => {
    const wallet = createDrillWallet();
    const res = runLegacyShorDrill(wallet, "TRANSFER 100 QOR TO ATTACKER");
    expect(res.status).toBe("BREACHED");
    expect(res.classicalValid).toBe(true);
    expect(res.pqValid).toBe(false);
  });

  it("blocks Shor-compromised secp256k1 key using ML-DSA-87 hybrid verification", () => {
    const wallet = createDrillWallet();
    const res = runHybridDefenseDrill(wallet, "TRANSFER 100 QOR TO ATTACKER", false);
    expect(res.status).toBe("DEFENDED");
    expect(res.classicalValid).toBe(true);
    expect(res.pqValid).toBe(false);
  });

  it("verifies legitimate owner hybrid signature (secp256k1 + ML-DSA-87)", () => {
    const wallet = createDrillWallet();
    const res = runHybridDefenseDrill(wallet, "DELEGATE 10 QOR TO VALIDATOR", true);
    expect(res.status).toBe("SIGNED");
    expect(res.classicalValid).toBe(true);
    expect(res.pqValid).toBe(true);
  });
});
