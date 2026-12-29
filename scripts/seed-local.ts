// Déploie GameChain sur un nœud Hardhat LOCAL, distribue des cartes de démo
// et écrit frontend/.env.local pour que l'interface pointe dessus.
//   Terminal 1 : npx hardhat node
//   Terminal 2 : npx hardhat run scripts/seed-local.ts --network localhost
import { network } from "hardhat";
import { readFile, writeFile } from "node:fs/promises";

const { ethers } = await network.create();

const { chainId } = await ethers.provider.getNetwork();
if (chainId !== 31337n) {
  throw new Error(`Script réservé au nœud local (chain ID reçu : ${chainId})`);
}

const [admin, alice, bob] = await ethers.getSigners();
const gameChain = await ethers.deployContract("GameChain");
await gameChain.waitForDeployment();
const address = await gameChain.getAddress();

const cards = JSON.parse(await readFile("integration/ipfs-cards.json", "utf8"));

// Alice : une commune, une rare, une épique. Bob : une commune, une rare, une légendaire.
const pick = (rarityId: number, n: number) => cards.filter((c: any) => c.rarityId === rarityId)[n];
const distribution = [
  [alice, pick(0, 0)],
  [bob, pick(0, 1)],
  [alice, pick(1, 0)],
  [bob, pick(1, 1)],
  [alice, pick(2, 0)],
  [bob, pick(3, 0)],
] as const;

for (const [user, card] of distribution) {
  const tx = await gameChain.mintCard(user.address, card.name, card.rarityId, card.metadataURI, card.imageCID);
  await tx.wait();
}

// Passe le verrou de 10 minutes pour pouvoir échanger immédiatement.
await ethers.provider.send("evm_increaseTime", [601]);
await ethers.provider.send("evm_mine", []);

await writeFile(
  "frontend/.env.local",
  [
    "VITE_CHAIN_ID=31337",
    "VITE_RPC_URL=http://127.0.0.1:8545",
    `VITE_CONTRACT_ADDRESS=${address}`,
    "VITE_DEPLOY_BLOCK=0",
    "",
  ].join("\n"),
);

console.log("Contrat local :", address);
console.log("Admin :", admin.address);
console.log("Alice :", alice.address);
console.log("Bob   :", bob.address);
console.log("frontend/.env.local écrit. Lancez : cd frontend && npm run dev");
