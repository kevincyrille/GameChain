import { useEffect, useState } from "react";
import { readProvider } from "../services/chain.js";

// Heure courante en secondes, recalée sur la blockchain si l'écart est important
// (utile sur un nœud local dont on a avancé le temps).
export function useNow() {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const sync = async () => {
      try {
        const block = await readProvider.getBlock("latest");
        const diff = block.timestamp - Math.floor(Date.now() / 1000);
        setOffset(diff > 30 ? diff : 0);
      } catch {
        // RPC indisponible : on garde l'horloge locale
      }
    };
    sync();
    const clock = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    const resync = setInterval(sync, 15000);
    return () => {
      clearInterval(clock);
      clearInterval(resync);
    };
  }, []);

  return now + offset;
}
