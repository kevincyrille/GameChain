import deployment from "@integration/GameChain.json";
import catalogue from "@integration/ipfs-cards.json";

const env = import.meta.env;

export const ABI = deployment.abi;
export const CATALOGUE = catalogue;
export const CHAIN_ID = Number(env.VITE_CHAIN_ID || deployment.chainId);
export const CONTRACT_ADDRESS = env.VITE_CONTRACT_ADDRESS || deployment.contractAddress;
export const RPC_URL = env.VITE_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
// Bloc du déploiement : point de départ de la lecture des événements.
export const DEPLOY_BLOCK = Number(env.VITE_DEPLOY_BLOCK ?? 12425299);

export const NETWORK_NAME = CHAIN_ID === 11155111 ? "Sepolia" : `réseau local (${CHAIN_ID})`;
export const EXPLORER = CHAIN_ID === 11155111 ? "https://sepolia.etherscan.io" : null;

export const IPFS_GATEWAYS = [
  env.VITE_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs/",
  "https://ipfs.io/ipfs/",
  "https://dweb.link/ipfs/",
];
