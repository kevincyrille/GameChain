import { useEffect, useState } from "react";
import { IPFS_GATEWAYS } from "../config/contract.js";

// Essaie les passerelles IPFS l'une après l'autre.
export default function CardImage({ cid, alt }) {
  const [gateway, setGateway] = useState(0);
  useEffect(() => setGateway(0), [cid]);

  if (gateway >= IPFS_GATEWAYS.length) return <div className="art missing">Image IPFS indisponible</div>;
  return (
    <img
      className="art"
      src={IPFS_GATEWAYS[gateway] + cid}
      alt={alt}
      loading="lazy"
      onError={() => setGateway((g) => g + 1)}
    />
  );
}
