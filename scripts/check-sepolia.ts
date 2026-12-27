
import { network } from "hardhat";

const { ethers } = await network.create();

const [admin] = await ethers.getSigners();

const blockchain = await ethers.provider.getNetwork();
const balance = await ethers.provider.getBalance(admin.address);

if (blockchain.chainId !== 11155111n) {
    throw new Error("Mauvais reseau Ethereum");
}

console.log("Reseau : Sepolia");
console.log("Chain ID :", blockchain.chainId.toString());
console.log("Adresse admin :", admin.address);
console.log("Solde :", ethers.formatEther(balance), "ETH");
console.log("Connexion reussie !");
