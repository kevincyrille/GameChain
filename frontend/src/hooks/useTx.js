import { useState } from "react";
import { Contract } from "ethers";
import { ABI, CONTRACT_ADDRESS } from "../config/contract.js";
import { useWallet } from "../context/WalletContext.jsx";
import { readableError } from "../utils/errors.js";

// Envoi d'une transaction : simulation, signature MetaMask, attente de confirmation.
export function useTx(onSuccess) {
  const { getSigner } = useWallet();
  const [status, setStatus] = useState({ type: null, text: "", hash: null });

  async function send(method, args, label) {
    let contract;
    try {
      setStatus({ type: "pending", text: `${label} : vérification…`, hash: null });
      contract = new Contract(CONTRACT_ADDRESS, ABI, await getSigner());
      await contract[method].staticCall(...args); // détecte le refus avant de payer du gaz
      setStatus({ type: "pending", text: `${label} : confirmez dans MetaMask…`, hash: null });
      const tx = await contract[method](...args);
      setStatus({ type: "pending", text: `${label} : transaction envoyée…`, hash: tx.hash });
      await tx.wait();
      setStatus({ type: "success", text: `${label} : confirmé.`, hash: tx.hash });
      await onSuccess?.();
    } catch (err) {
      setStatus({ type: "error", text: readableError(err, contract?.interface), hash: null });
    }
  }

  return { send, status, busy: status.type === "pending" };
}
