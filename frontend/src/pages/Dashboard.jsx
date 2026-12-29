import { Link } from "react-router-dom";
import CardTile from "../components/CardTile.jsx";
import { Countdown, LoadState, RequireWallet } from "../components/ui.jsx";
import { useWallet } from "../context/WalletContext.jsx";
import { useLoad } from "../hooks/useLoad.js";
import { useNow } from "../hooks/useNow.js";
import { loadAllCards, loadCooldown, loadTrades } from "../services/chain.js";
import { sameAddress } from "../utils/format.js";
import { MAX_CARDS } from "../utils/rules.js";

function Content() {
  const { account } = useWallet();
  const now = useNow();
  const { data, loading, error } = useLoad(async () => {
    const [cards, cooldown, trades] = await Promise.all([loadAllCards(), loadCooldown(account), loadTrades()]);
    return { mine: cards.filter((c) => sameAddress(c.owner, account)), cooldown, trades };
  }, [account]);

  if (!data) return <LoadState loading={loading} error={error} />;
  const incoming = data.trades.filter(
    (t) => t.status === 0 && now < t.expiresAt && sameAddress(t.recipient, account),
  ).length;

  return (
    <>
      <h1>Ma collection</h1>
      <section className="grid stats">
        <div className="panel">
          <h3>Cartes possédées</h3>
          <p className="big">{data.mine.length} / {MAX_CARDS}</p>
          <progress value={data.mine.length} max={MAX_CARDS} />
          {data.mine.length >= MAX_CARDS && <p>Limite atteinte : vous pouvez toujours échanger.</p>}
        </div>
        <div className="panel">
          <h3>Cooldown</h3>
          <Countdown until={data.cooldown} now={now} active="Encore" done="Aucun cooldown" />
        </div>
        <div className="panel">
          <h3>Offres reçues</h3>
          <p className="big">{incoming}</p>
          <Link to="/echanges">Gérer les échanges</Link>
        </div>
      </section>
      <LoadState error={error} />
      {data.mine.length === 0 ? (
        <p className="muted">Aucune carte pour l'instant. Seul l'administrateur peut en attribuer.</p>
      ) : (
        <section className="grid cards">
          {data.mine.map((c) => <CardTile key={c.tokenId} card={c} now={now} />)}
        </section>
      )}
    </>
  );
}

export default function Dashboard() {
  return (
    <RequireWallet>
      <Content />
    </RequireWallet>
  );
}
