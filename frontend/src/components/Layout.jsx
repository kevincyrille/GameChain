import { Link, NavLink, Outlet } from "react-router-dom";
import { useWallet } from "../context/WalletContext.jsx";
import { NETWORK_NAME } from "../config/contract.js";
import { shortAddress } from "../utils/format.js";

export default function Layout() {
  const { account, isAdmin, wrongNetwork, connect, switchNetwork, error } = useWallet();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">GameChain</Link>
        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/catalogue">Catalogue</NavLink>
          <NavLink to="/echanges">Échanges</NavLink>
          <NavLink to="/historique">Historique</NavLink>
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        {account ? (
          <Link to="/connexion" className="button ghost">{shortAddress(account)}</Link>
        ) : (
          <button onClick={connect}>Connecter MetaMask</button>
        )}
      </header>
      {wrongNetwork && (
        <div className="banner">
          MetaMask n'est pas sur {NETWORK_NAME}. <button onClick={switchNetwork}>Changer de réseau</button>
        </div>
      )}
      {error && <div className="banner">{error}</div>}
      <main>
        <Outlet />
      </main>
      <footer>Projet académique — ERC-721 sur Ethereum Sepolia</footer>
    </>
  );
}
