import { Link } from "react-router-dom";
import { useWallet } from "../context/WalletContext.jsx";

export default function Home() {
  const { account, connect } = useWallet();
  return (
    <>
      <section className="hero">
        <h1>Collectionnez et échangez des cartes dont vous êtes vraiment propriétaire.</h1>
        <p>
          Chaque carte est un NFT ERC-721. Les échanges se font une carte contre une carte, de même valeur,
          et les règles sont appliquées par le smart contract.
        </p>
        {account ? (
          <Link to="/dashboard" className="button">Voir ma collection</Link>
        ) : (
          <button onClick={connect}>Connecter MetaMask</button>
        )}
        <Link to="/catalogue" className="button ghost">Parcourir le catalogue</Link>
      </section>
      <section className="grid rules">
        {[
          ["4 cartes maximum", "La limite est la même pour tous les collectionneurs."],
          ["Valeur égale", "10, 30, 50 ou 100 points selon la rareté. Aucun paiement."],
          ["Cooldown 5 min", "Après un échange réussi, les deux participants patientent."],
          ["Verrou 10 min", "Une carte reçue ne peut pas repartir immédiatement."],
          ["Offre valable 24 h", "Le destinataire accepte ou refuse, le créateur peut annuler."],
        ].map(([title, text]) => (
          <div className="panel" key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
