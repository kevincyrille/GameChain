import { useState } from "react";
import { isAddress } from "ethers";
import CardImage from "../components/CardImage.jsx";
import { RequireWallet, TxStatus } from "../components/ui.jsx";
import { CATALOGUE } from "../config/contract.js";
import { useWallet } from "../context/WalletContext.jsx";
import { useLoad } from "../hooks/useLoad.js";
import { useTx } from "../hooks/useTx.js";
import { reader } from "../services/chain.js";
import { MESSAGES } from "../utils/errors.js";
import { RARITIES } from "../utils/format.js";
import { MAX_CARDS } from "../utils/rules.js";

function Content() {
  const { isAdmin, wrongNetwork } = useWallet();
  const [name, setName] = useState(CATALOGUE[0]?.name ?? "");
  const [recipient, setRecipient] = useState("");
  const model = CATALOGUE.find((m) => m.name === name);
  const valid = isAddress(recipient);

  const balance = useLoad(
    async () => (valid ? Number(await reader.balanceOf(recipient)) : null),
    [recipient],
  );
  const tx = useTx(balance.reload);

  if (!isAdmin) return <p className="notice error">{MESSAGES.OwnableUnauthorizedAccount}</p>;
  const full = balance.data >= MAX_CARDS;

  const mint = async (e) => {
    e.preventDefault();
    await tx.send(
      "mintCard",
      [recipient, model.name, model.rarityId, model.metadataURI, model.imageCID],
      `Création de ${model.name}`,
    );
  };

  return (
    <>
      <h1>Administration</h1>
      <TxStatus status={tx.status} />
      <div className="detail">
        {model && (
          <div className={`card ${model.rarity}`}>
            <CardImage cid={model.imageCID} alt={model.name} />
          </div>
        )}
        <form className="panel" onSubmit={mint}>
          <h2>Créer et attribuer une carte</h2>
          <label>
            Modèle
            <select value={name} onChange={(e) => setName(e.target.value)}>
              {CATALOGUE.map((m) => (
                <option key={m.name} value={m.name}>{m.name} — {RARITIES[m.rarityId].label} ({m.value} pts)</option>
              ))}
            </select>
          </label>
          <label>
            Adresse du bénéficiaire
            <input value={recipient} onChange={(e) => setRecipient(e.target.value.trim())} placeholder="0x…" />
          </label>
          {recipient && !valid && <p className="notice error">Adresse Ethereum invalide.</p>}
          {valid && balance.data !== null && <p>Cartes actuelles : {balance.data} / {MAX_CARDS}</p>}
          {full && <p className="notice warn">{MESSAGES.CapacityReached}</p>}
          <button disabled={!model || !valid || full || tx.busy || wrongNetwork}>Créer le NFT</button>
        </form>
      </div>
    </>
  );
}

export default function Admin() {
  return (
    <RequireWallet>
      <Content />
    </RequireWallet>
  );
}
