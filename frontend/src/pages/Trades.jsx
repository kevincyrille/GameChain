import { useState } from "react";
import { Link } from "react-router-dom";
import { Address, LoadState, RequireWallet, TxStatus } from "../components/ui.jsx";
import { useWallet } from "../context/WalletContext.jsx";
import { useLoad } from "../hooks/useLoad.js";
import { useNow } from "../hooks/useNow.js";
import { useTx } from "../hooks/useTx.js";
import { loadAllCards, loadCooldown, loadTrades } from "../services/chain.js";
import { formatDuration, sameAddress, shortAddress } from "../utils/format.js";
import { isActive, tradeBlockers, tradeState } from "../utils/rules.js";

const describe = (c) => (c ? `${c.name} #${c.tokenId} (${c.value} pts)` : "—");

function CardSelect({ label, cards, value, onChange, now }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choisir une carte…</option>
        {cards.map((c) => (
          <option key={c.tokenId} value={c.tokenId}>
            {describe(c)}{isActive(c.lockedUntil, now) ? " — verrouillée" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

function Content() {
  const { account, wrongNetwork } = useWallet();
  const now = useNow();
  const [recipient, setRecipient] = useState("");
  const [offeredId, setOfferedId] = useState("");
  const [requestedId, setRequestedId] = useState("");

  const { data, loading, error, reload } = useLoad(async () => {
    const [cards, trades] = await Promise.all([loadAllCards(), loadTrades()]);
    const users = [...new Set([account, ...cards.map((c) => c.owner)])];
    const cooldowns = Object.fromEntries(
      await Promise.all(users.map(async (u) => [u, await loadCooldown(u)])),
    );
    return { cards, trades, cooldowns };
  }, [account]);
  const tx = useTx(reload);

  if (!data) return <LoadState loading={loading} error={error} />;

  const byId = Object.fromEntries(data.cards.map((c) => [c.tokenId, c]));
  const versions = Object.fromEntries(data.cards.map((c) => [c.tokenId, c.version]));
  const mine = data.cards.filter((c) => sameAddress(c.owner, account));
  const collectors = [...new Set(data.cards.map((c) => c.owner))].filter((o) => !sameAddress(o, account));
  const theirs = data.cards.filter((c) => sameAddress(c.owner, recipient));

  const offered = mine.find((c) => c.tokenId === Number(offeredId));
  const requested = theirs.find((c) => c.tokenId === Number(requestedId));
  const blockers = tradeBlockers({
    offered,
    requested,
    proposer: account,
    recipient,
    cooldowns: { proposer: data.cooldowns[account], recipient: data.cooldowns[recipient] },
    now,
  });

  const propose = async (e) => {
    e.preventDefault();
    await tx.send("proposeTrade", [offered.tokenId, requested.tokenId], "Proposition");
  };

  const renderTrade = (t, sent) => {
    const state = tradeState(t, versions, now);
    const give = byId[t.offeredTokenId];
    const get = byId[t.requestedTokenId];
    const reasons = state.open
      ? tradeBlockers({
          offered: give,
          requested: get,
          proposer: t.proposer,
          recipient: t.recipient,
          cooldowns: { proposer: data.cooldowns[t.proposer], recipient: data.cooldowns[t.recipient] },
          now,
        })
      : [];
    const disabled = tx.busy || wrongNetwork;
    return (
      <li className="panel" key={t.id}>
        <p>
          <strong>Offre n°{t.id}</strong>{" "}
          <span className={`badge ${state.open && !state.stale ? "ok" : "warn"}`}>{state.label}</span>
        </p>
        <p>
          {sent ? "À " : "De "}<Address value={sent ? t.recipient : t.proposer} />
        </p>
        <p>
          <Link to={`/carte/${t.offeredTokenId}`}>{describe(give)}</Link> ⇄{" "}
          <Link to={`/carte/${t.requestedTokenId}`}>{describe(get)}</Link>
        </p>
        {state.open && <p className="muted">Expire dans {formatDuration(t.expiresAt - now)}</p>}
        {state.stale && <p className="notice error">Une des cartes a déjà changé de propriétaire.</p>}
        {!state.stale && reasons.map((r) => <p className="notice warn" key={r}>{r}</p>)}
        {state.open && sent && (
          <button className="ghost" disabled={disabled} onClick={() => tx.send("cancelTrade", [t.id], "Annulation")}>
            Annuler
          </button>
        )}
        {state.open && !sent && (
          <>
            <button
              disabled={disabled || state.stale || reasons.length > 0}
              onClick={() => tx.send("acceptTrade", [t.id], "Acceptation")}
            >
              Accepter
            </button>
            <button className="ghost" disabled={disabled} onClick={() => tx.send("rejectTrade", [t.id], "Refus")}>
              Refuser
            </button>
          </>
        )}
      </li>
    );
  };

  const newestFirst = [...data.trades].reverse();
  const sentTrades = newestFirst.filter((t) => sameAddress(t.proposer, account));
  const receivedTrades = newestFirst.filter((t) => sameAddress(t.recipient, account));

  return (
    <>
      <h1>Échanges</h1>
      <TxStatus status={tx.status} />
      <LoadState error={error} />

      <form className="panel" onSubmit={propose}>
        <h2>Proposer un échange</h2>
        <CardSelect label="1. Ma carte" cards={mine} value={offeredId} onChange={setOfferedId} now={now} />
        <label>
          2. Destinataire
          <select
            value={recipient}
            onChange={(e) => {
              setRecipient(e.target.value);
              setRequestedId("");
            }}
          >
            <option value="">Choisir un collectionneur…</option>
            {collectors.map((a) => <option key={a} value={a}>{shortAddress(a)}</option>)}
          </select>
        </label>
        {recipient && <p className="mono muted">{recipient}</p>}
        <CardSelect label="3. Sa carte" cards={theirs} value={requestedId} onChange={setRequestedId} now={now} />
        {blockers.map((b) => <p className="notice warn" key={b}>{b}</p>)}
        <button disabled={!offered || !requested || blockers.length > 0 || tx.busy || wrongNetwork}>
          Envoyer la proposition
        </button>
      </form>

      <div className="columns">
        <section>
          <h2>Offres reçues</h2>
          {receivedTrades.length === 0 && <p className="muted">Aucune offre reçue.</p>}
          <ul className="list">{receivedTrades.map((t) => renderTrade(t, false))}</ul>
        </section>
        <section>
          <h2>Offres envoyées</h2>
          {sentTrades.length === 0 && <p className="muted">Aucune offre envoyée.</p>}
          <ul className="list">{sentTrades.map((t) => renderTrade(t, true))}</ul>
        </section>
      </div>
    </>
  );
}

export default function Trades() {
  return (
    <RequireWallet>
      <Content />
    </RequireWallet>
  );
}
