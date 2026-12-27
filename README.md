# GameChain

GameChain est une application décentralisée de collection
et d'échange de cartes numériques NFT sur Ethereum.

## Technologies

- Solidity
- Ethereum / Sepolia
- ERC-721 / OpenZeppelin
- Hardhat 3
- TypeScript / ethers.js
- IPFS / Pinata
- MetaMask

## Règles métier

- Maximum de 4 cartes par utilisateur.
- Création des NFT réservée à l'administrateur.
- Échange entre deux cartes de valeur identique.
- Acceptation obligatoire par le destinataire.
- Cooldown de 5 minutes après un échange.
- Verrouillage de 10 minutes après acquisition.
- Expiration des propositions après 24 heures.
- Conservation de l'historique des propriétaires.
- Interdiction des transferts directs hors échange.

## Raretés

| Rareté | Valeur |
|--------|--------|
| Commune | 10 |
| Rare | 30 |
| Épique | 50 |
| Légendaire | 100 |

## Installation

```bash
npm ci
```

## Compilation

```bash
npx hardhat compile
```

## Tests unitaires

```bash
npx hardhat test
```

Couverture des tests :

```bash
npx hardhat test --coverage
```

Le smart contract GameChain possède 27 tests validant
ses principales fonctionnalités et contraintes métier.

La couverture mesurée atteint 100 % des lignes et
des instructions du smart contract.

## Déploiement Sepolia

- Réseau : Sepolia
- Chain ID : 11155111
- Contrat : 0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2
- Standard : ERC-721
- Symbole : GCH

## IPFS

Le catalogue contient 17 modèles de cartes dont les
images et métadonnées sont stockées sur IPFS via Pinata.

Les données statiques sont conservées sur IPFS.
L'historique réel des propriétaires et les dates
de transfert sont enregistrés dans le smart contract.

## Structure du projet

- contracts/ : smart contract GameChain
- test/ : tests unitaires
- scripts/ : scripts de développement et de test
- ignition/ : configuration du déploiement
- images_gamechain/ : images des cartes
- metadata/ : métadonnées JSON
- integration/ : ABI, configuration et catalogue IPFS

## Intégration frontend

Le dossier integration/ contient :

- GameChain.json : ABI, adresse du contrat et réseau.
- ipfs-cards.json : catalogue IPFS des cartes.

## Sécurité

Les clés privées, le JWT Pinata et les fichiers
d'environnement ne doivent jamais être publiés.

Les secrets de déploiement sont gérés par le keystore
Hardhat. Le JWT Pinata est conservé dans un fichier
.env local.

## Tests sur Sepolia

Un échange entre deux comptes de test, Alice et Bob,
a été réalisé avec succès sur Sepolia.

Les propriétaires, les historiques, les inventaires,
le cooldown et le verrouillage ont été vérifiés.

Les scripts de ce scénario utilisent des comptes et
des identifiants de NFT spécifiques au déploiement
de test. Ils ne doivent pas être relancés sans
adapter leur configuration à l'état actuel du contrat.