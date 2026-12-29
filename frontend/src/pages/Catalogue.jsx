import { useState } from "react";
import CardTile from "../components/CardTile.jsx";
import { LoadState } from "../components/ui.jsx";
import { CATALOGUE } from "../config/contract.js";
import { useLoad } from "../hooks/useLoad.js";
import { useNow } from "../hooks/useNow.js";
import { loadAllCards } from "../services/chain.js";
import { RARITIES } from "../utils/format.js";

export default function Catalogue() {
  const [filter, setFilter] = useState(null);
  const now = useNow();
  const minted = useLoad(loadAllCards, []);
  const match = (rarity) => filter === null || rarity === filter;

  return (
    <>
      <h1>Catalogue</h1>
      <div className="filters">
        <button className={filter === null ? "" : "ghost"} onClick={() => setFilter(null)}>Toutes</button>
        {RARITIES.map((r) => (
          <button key={r.id} className={filter === r.id ? "" : "ghost"} onClick={() => setFilter(r.id)}>
            {r.label} · {r.value} pts
          </button>
        ))}
      </div>

      <h2>Modèles de cartes ({CATALOGUE.length})</h2>
      <section className="grid cards">
        {CATALOGUE.filter((m) => match(m.rarityId)).map((m) => (
          <CardTile key={m.name} card={{ ...m, rarity: m.rarityId }} />
        ))}
      </section>

      <h2>Cartes créées sur la blockchain</h2>
      <LoadState loading={minted.loading} error={minted.error} />
      {minted.data && (
        <section className="grid cards">
          {minted.data.filter((c) => match(c.rarity)).map((c) => (
            <CardTile key={c.tokenId} card={c} now={now} showOwner />
          ))}
        </section>
      )}
    </>
  );
}
