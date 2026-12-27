
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const JWT = process.env.PINATA_JWT;

if (!JWT) {
    throw new Error("JWT Pinata manquant");
}

const rarities = {
    common: 0,
    rare: 1,
    epic: 2,
    legendary: 3
};

const types = {
    common: "Commune",
    rare: "Rare",
    epic: "Epique",
    legendary: "Legendaire"
};

// Fonction d'envoi d'un fichier vers IPFS
async function uploadFile(content, filename, mimeType) {
    const formData = new FormData();

    const file = new File(
        [content],
        filename,
        { type: mimeType }
    );

    formData.append("file", file);
    formData.append("network", "public");

    const response = await fetch(
        "https://uploads.pinata.cloud/v3/files",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${JWT}`
            },
            body: formData
        }
    );

    if (!response.ok) {
        throw new Error(
            `Erreur Pinata : HTTP ${response.status}`
        );
    }

    const result = await response.json();
    const cid = result.data?.cid ?? result.cid;

    if (!cid) {
        throw new Error("CID non retourne");
    }

    return cid;
}

// Lecture du catalogue des cartes
const cards = JSON.parse(
    await readFile(
        "images_gamechain/manifest.json",
        "utf8"
    )
);

// Dossier des fichiers de metadonnees
await mkdir("metadata", { recursive: true });

// Reprise des envois deja effectues
const catalog = existsSync("ipfs-cards.json")
    ? JSON.parse(
        await readFile("ipfs-cards.json", "utf8")
    )
    : [];

// Mode test : uniquement la premiere carte
const selectedCards = process.argv.includes("--test")
    ? cards.slice(0, 1)
    : cards;

for (const card of selectedCards) {

    if (catalog.some(c => c.name === card.name)) {
        console.log(`${card.name} deja envoyee`);
        continue;
    }

    console.log(`\nTraitement : ${card.name}`);

    // Envoi de l'illustration
    const imagePath = path.join(
        "images_gamechain",
        card.image
    );

    const imageCID = await uploadFile(
        await readFile(imagePath),
        path.basename(imagePath),
        "image/jpeg"
    );

    console.log(`Image CID : ${imageCID}`);

    // Creation des metadonnees
    const metadata = {
        name: card.name,
        type: types[card.rarity],
        value: card.value,
        hash: imageCID,
        previousOwners: [],
        createdAt: 0,
        lastTransferAt: 0,
        description: `Carte GameChain : ${card.name}`,
        image: `ipfs://${imageCID}`,
        rarity: card.rarity
    };

    const filename =
        `${card.name.toLowerCase()}.json`;

    const json = JSON.stringify(metadata, null, 2);

    await writeFile(
        path.join("metadata", filename),
        json
    );

    // Envoi des metadonnees
    const metadataCID = await uploadFile(
        json,
        filename,
        "application/json"
    );

    console.log(`Metadata CID : ${metadataCID}`);

    // Enregistrement pour la creation future des NFT
    catalog.push({
        name: card.name,
        rarity: card.rarity,
        rarityId: rarities[card.rarity],
        value: card.value,
        imageCID,
        metadataCID,
        metadataURI: `ipfs://${metadataCID}`
    });

    await writeFile(
        "ipfs-cards.json",
        JSON.stringify(catalog, null, 2)
    );

    console.log(`${card.name} : OK`);
}

console.log(
    `\nTotal : ${catalog.length}/${cards.length} cartes`
);
