import { useState } from "react";
import { Link } from "react-router-dom";
import { Address, LoadState, TxLink } from "../components/ui.jsx";
import { useWallet } from "../context/WalletContext.jsx";
import { useLoad } from "../hooks/useLoad.js";
import { loadAllCards, loadEvents, loadTrades, reader } from "../services/chain.js";
import { formatDate, sameAddress } from "../utils/format.js";

const LABELS = {
  CardMinted: "Carte créée",
  TradeProposed: "Échange proposé",
  TradeAccepted: "Échange réalisé",
  TradeRejected: "Échange refusé",
  TradeCancelled: "Échange annulé",
};

export default function History() {
  const { account } = useWallet();
  const [onlyMine, setOnlyMine] = useState(false);

  // Les événements peuvent être longs à lire : pas de rafraîchissement automatique.
  const events = useLoad(loadEvents, [], 0);
  const state = useLoad(async () => {
    const [cards, trades] = await Promise.all([loadAllCards(), loadTrades()]);
    const owners = await Promise.all(cards.map((c) => reader.getCardHistory(c.tokenId)));
    return { cards: cards.map((c, i) => ({ ...c, history: [...owners[i]] })), trades };
  }, []);

  const cardById = Object.fromEntries((state.data?.cards ?? []).map((c) => [c.tokenId, c]));
  const cardLink = (id) => (
    <Link to={`/carte/${id}`}>{cardById[id]?.name ?? "Carte"} #{String(id)}</Link>
  );

  const rows = (events.data ?? []).map((e) => {
    if (e.name === "CardMinted") {
      return { ...e, parties: [e.args.recipient], cards: [Number(e.args.tokenId)] };
    }
    const trade = state.data?.trades[Number(e.args.tradeId) - 1];
    return {
      ...e,
      tradeId: Number(e.args.tradeId),
      parties: trade ? [trade.proposer, trade.recipient] : [],
      cards: trade ? [trade.offeredTokenId, trade.requestedTokenId] : [],
    };
  });
  const visible = onlyMine ? rows.filter((r) => r.parties.some((p) => sameAddress(p, account))) : rows;

  return (
    <>
      <h1>Historique</h1>
      <div className="filters">
        <button className="ghost" onClick={events.reload}>Actualiser</button>
        {account && (
          <label className="inline">
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
            Mes opérations seulement
          </label>
        )}
      </div>
      <LoadState loading={events.loading} error={events.error} />
      {events.data && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Opération</th><th>Cartes</th><th>Participants</th><th>Transaction</th></tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={`${r.txHash}-${r.index}`}>
                  <td>{formatDate(r.time)}</td>
                  <td>{LABELS[r.name]}{r.tradeId && ` (n°${r.tradeId})`}</td>
                  <td>{r.cards.map((id) => <div key={id}>{cardLink(id)}</div>)}</td>
                  <td>{r.parties.map((p) => <div key={p}><Address value={p} /></div>)}</td>
                  <td><TxLink hash={r.txHash} /></td>
                </tr>
              ))}
              {visible.length === 0 && <tr><td colSpan="5">Aucune opération.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <h2>Anciens propriétaires par carte</h2>
      <LoadState loading={state.loading} error={state.error} />
      <ul className="list">
        {state.data?.cards.map((c) => (
          <li className="panel" key={c.tokenId}>
            {cardLink(c.tokenId)} :{" "}
            {c.history.length === 0 ? <span className="muted">jamais échangée</span> : c.history.map((a, i) => (
              <span key={i}><Address value={a} /> → </span>
            ))}
            {c.history.length > 0 && <Address value={c.owner} />}
          </li>
        ))}
      </ul>
    </>
  );
}
