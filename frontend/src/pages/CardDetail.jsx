import { useParams } from "react-router-dom";
import CardImage from "../components/CardImage.jsx";
import { Address, Countdown, LoadState } from "../components/ui.jsx";
import { IPFS_GATEWAYS } from "../config/contract.js";
import { useLoad } from "../hooks/useLoad.js";
import { useNow } from "../hooks/useNow.js";
import { loadCard, reader } from "../services/chain.js";
import { cidFromUri, formatDate, RARITIES } from "../utils/format.js";

async function fetchMetadata(uri) {
  for (const gateway of IPFS_GATEWAYS) {
    try {
      const res = await fetch(gateway + cidFromUri(uri), { signal: AbortSignal.timeout(8000) });
      if (res.ok) return await res.json();
    } catch {
      // passerelle suivante
    }
  }
  return null;
}

export default function CardDetail() {
  const { tokenId } = useParams();
  const now = useNow();
  const chain = useLoad(async () => {
    if (!/^\d+$/.test(tokenId)) throw new Error("Identifiant de carte invalide.");
    const [card, history] = await Promise.all([loadCard(tokenId), reader.getCardHistory(tokenId)]);
    return { card, history: [...history] };
  }, [tokenId]);
  const uri = chain.data?.card.metadataURI;
  const metadata = useLoad(async () => (uri ? fetchMetadata(uri) : null), [uri], 0);

  if (!chain.data) return <LoadState loading={chain.loading} error={chain.error} />;
  const { card, history } = chain.data;
  const rarity = RARITIES[card.rarity];
  const meta = metadata.data;

  return (
    <div className="detail">
      <div className={`card ${rarity.key}`}>
        <CardImage cid={card.imageCID} alt={card.name} />
      </div>
      <div>
        <h1>{card.name} <span className="muted">#{card.tokenId}</span></h1>
        <Countdown until={card.lockedUntil} now={now} active="Verrouillée encore" done="Disponible à l'échange" />
        {meta?.description && <p>{meta.description}</p>}

        <section className="panel">
          <h2>Données de référence (blockchain)</h2>
          <dl>
            <dt>Rareté</dt><dd>{rarity.label}</dd>
            <dt>Valeur</dt><dd>{card.value} points</dd>
            <dt>Propriétaire</dt><dd><Address value={card.owner} /></dd>
            <dt>Créée le</dt><dd>{formatDate(card.createdAt)}</dd>
            <dt>Dernier transfert</dt><dd>{formatDate(card.lastTransferAt)}</dd>
          </dl>
          <h3>Anciens propriétaires</h3>
          {history.length === 0 ? (
            <p className="muted">Aucun : la carte n'a jamais été échangée.</p>
          ) : (
            <ol>{history.map((a, i) => <li key={i}><Address value={a} /></li>)}</ol>
          )}
        </section>

        <section className="panel">
          <h2>Métadonnées IPFS (instantané initial)</h2>
          {meta ? (
            <dl>
              {["name", "type", "value", "hash", "previousOwners", "createdAt", "lastTransferAt"].map((key) => (
                <div className="row" key={key}>
                  <dt>{key}</dt>
                  <dd className="mono">{JSON.stringify(meta[key])}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="muted">{metadata.loading ? "Chargement…" : "Métadonnées indisponibles."}</p>
          )}
          <a href={IPFS_GATEWAYS[0] + cidFromUri(card.metadataURI)} target="_blank" rel="noreferrer">
            Ouvrir le fichier JSON
          </a>
        </section>
      </div>
    </div>
  );
}
