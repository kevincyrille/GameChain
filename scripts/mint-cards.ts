
import { network } from "hardhat";
import { readFile } from "node:fs/promises";

const { ethers } = await network.create();

const contractAddress =
    "0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2";

const alice =
    "0x9E7d43Da1E69e529d9404500b28BBfA5B013F0d0";

const bob =
    "0x38f2CB84Ad32A57328Cb4D922c1DbBE44153681e";

const gameChain = await ethers.getContractAt(
    "GameChain",
    contractAddress
);

const blockchain = await ethers.provider.getNetwork();

if (blockchain.chainId !== 11155111n) {
    throw new Error("Mauvais reseau Ethereum");
}

// Lecture du catalogue IPFS
const cards = JSON.parse(
    await readFile("ipfs-cards.json", "utf8")
);

// Attribution des cartes aux utilisateurs
const distribution = [
    { name: "Braizou", recipient: alice },
    { name: "Voltiko", recipient: bob }
];

for (const item of distribution) {

    const card = cards.find(
        (c: { name: string }) => c.name === item.name
    );

    if (!card) {
        throw new Error(`Carte introuvable : ${item.name}`);
    }

    // Eviter de creer deux fois le meme NFT
    const supply = await gameChain.totalSupply();
    let alreadyMinted = false;

    for (let i = 0n; i < supply; i++) {
        const tokenId = await gameChain.tokenByIndex(i);

        if (await gameChain.tokenURI(tokenId) === card.metadataURI) {
            alreadyMinted = true;
            break;
        }
    }

    if (alreadyMinted) {
        console.log(`${card.name} deja cree`);
        continue;
    }

    console.log(`\nCreation de ${card.name}...`);

    const tx = await gameChain.mintCard(
        item.recipient,
        card.name,
        card.rarityId,
        card.metadataURI,
        card.imageCID
    );

    console.log("Transaction :", tx.hash);

    await tx.wait();

    console.log(`${card.name} : NFT cree avec succes`);
}

// Verification de la distribution
console.log(
    "\nNombre total de NFT :",
    (await gameChain.totalSupply()).toString()
);

console.log(
    "Cartes Alice :",
    (await gameChain.getUserCards(alice)).map(String)
);

console.log(
    "Cartes Bob :",
    (await gameChain.getUserCards(bob)).map(String)
);
