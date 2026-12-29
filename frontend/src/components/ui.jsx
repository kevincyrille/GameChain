import { useWallet } from "../context/WalletContext.jsx";
import { EXPLORER } from "../config/contract.js";
import { readableError } from "../utils/errors.js";
import { formatDuration, sameAddress, shortAddress } from "../utils/format.js";

export function Address({ value }) {
  const { account, admin } = useWallet();
  const tag = sameAddress(value, account) ? " (vous)" : sameAddress(value, admin) ? " (admin)" : "";
  const text = shortAddress(value) + tag;
  return EXPLORER ? (
    <a href={`${EXPLORER}/address/${value}`} target="_blank" rel="noreferrer" title={value}>{text}</a>
  ) : (
    <span title={value}>{text}</span>
  );
}

export function TxLink({ hash }) {
  const text = `${hash.slice(0, 10)}…${hash.slice(-6)}`;
  return EXPLORER ? (
    <a href={`${EXPLORER}/tx/${hash}`} target="_blank" rel="noreferrer" title={hash}>{text}</a>
  ) : (
    <code title={hash}>{text}</code>
  );
}

export function TxStatus({ status }) {
  if (!status.type) return null;
  return (
    <p className={`notice ${status.type}`} role="status">
      {status.text} {status.hash && <TxLink hash={status.hash} />}
    </p>
  );
}

export function Countdown({ until, now, active, done }) {
  return now < until ? (
    <span className="badge warn">{active} {formatDuration(until - now)}</span>
  ) : (
    <span className="badge ok">{done}</span>
  );
}

export function LoadState({ loading, error }) {
  if (error) return <p className="notice error">Lecture impossible : {readableError(error)}</p>;
  if (loading) return <p className="muted">Chargement depuis la blockchain…</p>;
  return null;
}

export function RequireWallet({ children }) {
  const { account, connect } = useWallet();
  if (account) return children;
  return (
    <section className="panel center">
      <p>Connectez votre portefeuille pour accéder à cette page.</p>
      <button onClick={connect}>Connecter MetaMask</button>
    </section>
  );
}
