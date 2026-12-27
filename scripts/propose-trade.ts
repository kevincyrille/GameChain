import { network } from "hardhat";

const { ethers } = await network.create();

const CONTRACT_ADDRESS =
  "0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2";

const ALICE_ADDRESS =
  "0x9E7d43Da1E69e529d9404500b28BBfA5B013F0d0";

const BOB_ADDRESS =
  "0x38f2CB84Ad32A57328Cb4D922c1DbBE44153681e";

const chain = await ethers.provider.getNetwork();

if (chain.chainId !== 11155111n) {
  throw new Error("Reseau incorrect");
}

const [, alice, bob] = await ethers.getSigners();

if (
  !alice ||
  !bob ||
  alice.address.toLowerCase() !== ALICE_ADDRESS.toLowerCase() ||
  bob.address.toLowerCase() !== BOB_ADDRESS.toLowerCase()
) {
  throw new Error("Configuration des comptes incorrecte");
}

const gameChain = await ethers.getContractAt(
  "GameChain",
  CONTRACT_ADDRESS,
  alice
);

const owner1 = await gameChain.ownerOf(1n);
const owner2 = await gameChain.ownerOf(2n);

if (owner1 !== alice.address || owner2 !== bob.address) {
  throw new Error("Proprietaires incorrects");
}

if (
  (await gameChain.isLocked(1n)) ||
  (await gameChain.isLocked(2n))
) {
  throw new Error("Les cartes sont encore verrouillees");
}

if (
  (await gameChain.isOnCooldown(alice.address)) ||
  (await gameChain.isOnCooldown(bob.address))
) {
  throw new Error("Cooldown actif");
}

console.log("Alice :", alice.address);
console.log("Bob :", bob.address);

const tradeId = await gameChain.nextTradeId();

console.log("\nProposition : Braizou contre Voltiko");

const tx = await gameChain.proposeTrade(1n, 2n);

console.log("Transaction :", tx.hash);

await tx.wait();

const trade = await gameChain.getTrade(tradeId);

console.log("ID de l'echange :", tradeId.toString());
console.log("Statut :", trade.status.toString());
console.log("Proposition creee avec succes !");