import { useState } from "react";
import {
  CHAIN_ID,
  createDrillWallet,
  runHybridDefenseDrill,
  runLegacyShorDrill,
  type DrillOutcome,
} from "./arena";

export default function App() {
  const [wallet, setWallet] = useState(() => createDrillWallet());
  const [payload, setPayload] = useState("TRANSFER 250 QOR TO 0xAttackerVault");
  const [outcome, setOutcome] = useState<DrillOutcome | null>(null);

  function handleRotate() {
    setWallet(createDrillWallet());
    setOutcome(null);
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="emblem">QD</div>
          <div>
            <h1>QoreDrill Arena</h1>
            <p className="sub">
              Quantum Shor&apos;s Attack vs. ML-DSA-87 Hybrid Defense Simulator · {CHAIN_ID}
            </p>
          </div>
        </div>
        <button className="btn-ghost" onClick={handleRotate}>
          Generate New Drill Wallet
        </button>
      </header>

      <section
        className={`arena-banner ${
          !outcome
            ? "banner-idle"
            : outcome.status === "BREACHED"
              ? "banner-breached"
              : outcome.status === "DEFENDED"
                ? "banner-defended"
                : "banner-signed"
        }`}
      >
        <div>
          <strong>
            {!outcome
              ? "ARENA READY — SELECT AN ATTACK OR DEFENSE DRILL"
              : `DRILL RESULT: ${outcome.status} (${outcome.mode})`}
          </strong>
          <p className="banner-desc">
            {outcome
              ? outcome.summary
              : "Compare classical ECDSA vulnerability against QoreChain's mandatory ML-DSA-87 hybrid verification."}
          </p>
        </div>
        <div className="btn-group">
          <button
            className="btn-crimson"
            onClick={() => setOutcome(runLegacyShorDrill(wallet, payload))}
          >
            1. Launch Shor&apos;s Attack (Legacy ECDSA)
          </button>
          <button
            className="btn-cobalt"
            onClick={() => setOutcome(runHybridDefenseDrill(wallet, payload, false))}
          >
            2. Attack Hybrid Tx (ML-DSA-87 Shield)
          </button>
          <button
            className="btn-emerald"
            onClick={() => setOutcome(runHybridDefenseDrill(wallet, payload, true))}
          >
            3. Sign Legitimate Hybrid Tx
          </button>
        </div>
      </section>

      <main className="grid">
        <section className="panel">
          <h2>Target QoreChain Account &amp; PoP</h2>
          <div className="kv">
            <div>
              <span>Bech32 Address</span>
              <code>{wallet.bech32}</code>
            </div>
            <div>
              <span>EVM Address</span>
              <code>{wallet.evmHex}</code>
            </div>
            <div>
              <span>Proof-of-Possession (v2)</span>
              <code>
                {wallet.popVerified ? "VERIFIED" : "INVALID"} · {wallet.popHex}
              </code>
            </div>
            <div>
              <span>ML-DSA-87 Public Key</span>
              <code>{wallet.pqKey.publicKey.length} bytes (FIPS 204)</code>
            </div>
          </div>

          <label className="input-label">
            Simulated Transaction Payload
            <input value={payload} onChange={(e) => setPayload(e.target.value)} />
          </label>
        </section>

        <section className="panel">
          <h2>Cryptographic Layer Telemetry</h2>
          <div className="telemetry">
            <div className={`layer-box ${outcome?.classicalValid ? "ok" : ""}`}>
              <span>Layer 1: Classical secp256k1</span>
              <strong>
                {outcome ? (outcome.classicalValid ? "VALID (64 B)" : "INVALID") : "PENDING"}
              </strong>
            </div>
            <div
              className={`layer-box ${
                outcome ? (outcome.pqValid ? "ok" : "blocked") : ""
              }`}
            >
              <span>Layer 2: Post-Quantum ML-DSA-87</span>
              <strong>
                {outcome
                  ? outcome.pqValid
                    ? "VERIFIED (4627 B)"
                    : "REJECTED / MISSING"
                  : "PENDING"}
              </strong>
            </div>
            <div className="layer-box">
              <span>Total Hybrid Signature Size</span>
              <strong>{outcome ? `${outcome.sigBytes} bytes` : "—"}</strong>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
