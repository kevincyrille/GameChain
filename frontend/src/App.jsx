import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Connect from "./pages/Connect.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Catalogue from "./pages/Catalogue.jsx";
import CardDetail from "./pages/CardDetail.jsx";
import Trades from "./pages/Trades.jsx";
import History from "./pages/History.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="connexion" element={<Connect />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="catalogue" element={<Catalogue />} />
        <Route path="carte/:tokenId" element={<CardDetail />} />
        <Route path="echanges" element={<Trades />} />
        <Route path="historique" element={<History />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<p>Page introuvable.</p>} />
      </Route>
    </Routes>
  );
}
