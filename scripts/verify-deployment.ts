
import { network } from "hardhat";

const { ethers } = await network.create();

const address = "0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2";

const gameChain = await ethers.getContractAt(
    "GameChain",
    address
);

const [admin] = await ethers.getSigners();

console.log("Nom :", await gameChain.name());
console.log("Symbole :", await gameChain.symbol());
console.log("Administrateur :", await gameChain.owner());
console.log("Nombre de NFT :", (await gameChain.totalSupply()).toString());
console.log("Maximum de cartes :", (await gameChain.MAX_CARDS()).toString());

console.log(
    "Administrateur correct :",
    (await gameChain.owner()).toLowerCase() ===
    admin.address.toLowerCase()
);
