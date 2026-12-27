import { network } from "hardhat";
import assert from "node:assert/strict";

const { ethers } = await network.create();

const CONTRACT_ADDRESS =
  "0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2";

const chain = await ethers.provider.getNetwork();

assert.equal(chain.chainId, 11155111n);

const [, alice, bob] = await ethers.getSigners();

const gameChain = await ethers.getContractAt(
  "GameChain",
  CONTRACT_ADDRESS,
  bob
);

const tradeId = 1n;

const trade = await gameChain.getTrade(tradeId);

assert.equal(trade.status, 0n);
assert.equal(trade.proposer, alice.address);
assert.equal(trade.recipient, bob.address);

console.log("Bob accepte l'echange...");

const tx = await gameChain.acceptTrade(tradeId);

console.log("Transaction :", tx.hash);

await tx.wait();

// Verification du statut
const updatedTrade = await gameChain.getTrade(tradeId);
assert.equal(updatedTrade.status, 1n);

console.log("\nEchange accepte avec succes !");

// Verification des nouveaux proprietaires
assert.equal(await gameChain.ownerOf(1n), bob.address);
assert.equal(await gameChain.ownerOf(2n), alice.address);

console.log("Proprietaires : OK");

// Verification des historiques
const history1 = await gameChain.getCardHistory(1n);
const history2 = await gameChain.getCardHistory(2n);

assert.deepEqual(Array.from(history1), [alice.address]);
assert.deepEqual(Array.from(history2), [bob.address]);

console.log("Historique des proprietaires : OK");

// Verification du cooldown
assert.equal(await gameChain.isOnCooldown(alice.address), true);
assert.equal(await gameChain.isOnCooldown(bob.address), true);

console.log("Cooldown : OK");

// Verification du verrouillage
assert.equal(await gameChain.isLocked(1n), true);
assert.equal(await gameChain.isLocked(2n), true);

console.log("Verrouillage : OK");

// Verification des inventaires
assert.deepEqual(
  Array.from(await gameChain.getUserCards(alice.address)),
  [2n]
);

assert.deepEqual(
  Array.from(await gameChain.getUserCards(bob.address)),
  [1n]
);

console.log("Inventaires : OK");

console.log("\nTous les tests de l'echange sont valides !");