import { Link } from "react-router-dom";
import { useWallet } from "../context/WalletContext.jsx";
import { CHAIN_ID, CONTRACT_ADDRESS, NETWORK_NAME } from "../config/contract.js";
import { Address } from "../components/ui.jsx";

export default function Connect() {
  const { account, chainId, wrongNetwork, hasWallet, isAdmin, connect, disconnect, switchNetwork } = useWallet();
  return (
    <section className="panel narrow">
      <h1>Connexion</h1>
      {!hasWallet && (
        <p className="notice error">
          MetaMask est introuvable. Installez l'extension depuis metamask.io puis rechargez la page.
        </p>
      )}
      {account ? (
        <>
          <dl>
            <dt>Adresse</dt>
            <dd className="mono">{account}</dd>
            <dt>Réseau</dt>
            <dd>
              {wrongNetwork ? (
                <span className="badge warn">Mauvais réseau (chain ID {chainId})</span>
              ) : (
                <span className="badge ok">{NETWORK_NAME} ({CHAIN_ID})</span>
              )}
            </dd>
            <dt>Rôle</dt>
            <dd>{isAdmin ? "Administrateur" : "Collectionneur"}</dd>
            <dt>Contrat</dt>
            <dd><Address value={CONTRACT_ADDRESS} /></dd>
          </dl>
          {wrongNetwork && <button onClick={switchNetwork}>Passer sur {NETWORK_NAME}</button>}
          <Link to="/dashboard" className="button">Aller au dashboard</Link>
          <button className="ghost" onClick={disconnect}>Déconnecter</button>
        </>
      ) : (
        <button onClick={connect}>Connecter MetaMask</button>
      )}
    </section>
  );
}
