import { Link } from "react-router-dom";
import CardImage from "./CardImage.jsx";
import { Address, Countdown } from "./ui.jsx";
import { RARITIES } from "../utils/format.js";

export default function CardTile({ card, now, showOwner }) {
  const rarity = RARITIES[card.rarity];
  return (
    <article className={`card ${rarity.key}`}>
      <CardImage cid={card.imageCID} alt={card.name} />
      <div className="card-body">
        <h3>{card.name}{card.tokenId && <span className="muted"> #{card.tokenId}</span>}</h3>
        <p>{rarity.label} · <strong>{card.value} pts</strong></p>
        {showOwner && <p>Propriétaire : <Address value={card.owner} /></p>}
        {card.tokenId && (
          <>
            <Countdown until={card.lockedUntil} now={now} active="Verrouillée" done="Disponible" />
            <Link to={`/carte/${card.tokenId}`}>Voir le détail</Link>
          </>
        )}
      </div>
    </article>
  );
}
