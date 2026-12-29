import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BrowserProvider, getAddress, toQuantity } from "ethers";
import { CHAIN_ID, EXPLORER, NETWORK_NAME, RPC_URL } from "../config/contract.js";
import { reader } from "../services/chain.js";
import { readableError } from "../utils/errors.js";
import { sameAddress } from "../utils/format.js";

const WalletContext = createContext(null);
export const useWallet = () => useContext(WalletContext);

const DISCONNECTED = "gamechain:disconnected";

export function WalletProvider({ children }) {
  const ethereum = window.ethereum;
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");

  const applyAccounts = useCallback((accounts) => {
    setAccount(accounts?.[0] ? getAddress(accounts[0]) : null);
  }, []);

  useEffect(() => {
    reader.owner().then(setAdmin).catch(() => setAdmin(null));
  }, []);

  useEffect(() => {
    if (!ethereum) return;
    const onChain = (hex) => setChainId(Number(hex));
    ethereum.request({ method: "eth_chainId" }).then(onChain).catch(() => {});
    if (!localStorage.getItem(DISCONNECTED)) {
      ethereum.request({ method: "eth_accounts" }).then(applyAccounts).catch(() => {});
    }
    ethereum.on?.("accountsChanged", applyAccounts);
    ethereum.on?.("chainChanged", onChain);
    return () => {
      ethereum.removeListener?.("accountsChanged", applyAccounts);
      ethereum.removeListener?.("chainChanged", onChain);
    };
  }, [ethereum, applyAccounts]);

  async function connect() {
    setError("");
    if (!ethereum) return setError("MetaMask n'est pas installé dans ce navigateur.");
    try {
      const accounts = await ethereum.request({ method: "eth_requestAccounts" });
      localStorage.removeItem(DISCONNECTED);
      applyAccounts(accounts);
      setChainId(Number(await ethereum.request({ method: "eth_chainId" })));
    } catch (err) {
      setError(readableError(err));
    }
  }

  function disconnect() {
    localStorage.setItem(DISCONNECTED, "1");
    setAccount(null);
  }

  async function switchNetwork() {
    setError("");
    const hex = toQuantity(CHAIN_ID);
    try {
      await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
    } catch (err) {
      if (err.code !== 4902) return setError(readableError(err));
      try {
        await ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: hex,
              chainName: NETWORK_NAME,
              rpcUrls: [RPC_URL],
              nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
              ...(EXPLORER && { blockExplorerUrls: [EXPLORER] }),
            },
          ],
        });
      } catch (addError) {
        setError(readableError(addError));
      }
    }
  }

  const getSigner = useCallback(async () => {
    const provider = new BrowserProvider(window.ethereum);
    const { chainId: current } = await provider.getNetwork();
    if (Number(current) !== CHAIN_ID) throw new Error(`Passez MetaMask sur ${NETWORK_NAME}.`);
    return provider.getSigner(account);
  }, [account]);

  const value = {
    account,
    chainId,
    admin,
    error,
    hasWallet: Boolean(ethereum),
    wrongNetwork: Boolean(account) && chainId !== CHAIN_ID,
    isAdmin: sameAddress(account, admin),
    connect,
    disconnect,
    switchNetwork,
    getSigner,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
