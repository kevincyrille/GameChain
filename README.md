# GameChain

Application décentralisée de collection et d'échange de cartes numériques NFT (ERC-721) sur Ethereum Sepolia.

## Technologies

Solidity, OpenZeppelin, Hardhat 3, TypeScript, React, Vite, ethers.js v6, MetaMask, IPFS / Pinata.

## Règles métier (appliquées par le smart contract)

- 4 cartes maximum par utilisateur.
- Création des NFT réservée à l'administrateur.
- Échange d'une carte contre une carte de même valeur, avec acceptation du destinataire.
- Cooldown de 5 minutes après un échange, pour les deux participants.
- Verrouillage de 10 minutes après l'acquisition d'une carte.
- Expiration des propositions après 24 heures.
- Historique des propriétaires conservé.
- Transferts directs interdits.

| Rareté | Valeur |
|---|---|
| Commune | 10 |
| Rare | 30 |
| Épique | 50 |
| Légendaire | 100 |

## Structure

```
contracts/        smart contract GameChain
test/             tests unitaires du contrat
ignition/         module de déploiement
scripts/          scripts Hardhat (dont seed-local.ts)
images_gamechain/ illustrations
metadata/         métadonnées JSON
integration/      ABI + adresse (GameChain.json) et catalogue IPFS (ipfs-cards.json)
frontend/         interface React
  src/config/       réseau, contrat, passerelles IPFS
  src/context/      connexion MetaMask
  src/services/     lectures de la blockchain
  src/hooks/        chargement, horloge, transactions
  src/components/   composants réutilisables
  src/pages/        les pages de l'application
  src/utils/        règles, erreurs, formatage
  test/             tests unitaires de l'interface
docs/             plan de test
```

## Prérequis

- Node.js 22.12 ou plus récent
- MetaMask
- ETH de test Sepolia pour signer des transactions

## Lancer l'interface (Sepolia)

```bash
cd frontend
npm ci
npm run dev
```

Ouvrir http://localhost:5173. Aucune configuration n'est nécessaire : l'adresse et l'ABI viennent de `integration/GameChain.json`. Pour changer de RPC ou de passerelle IPFS, voir `frontend/.env.example`.

## Lancer en local (sans ETH de test)

Depuis la racine du projet :

```bash
npm ci
npx hardhat node                                                  # terminal 1
npx hardhat run scripts/seed-local.ts --network localhost         # terminal 2
cd frontend && npm ci && npm run dev                              # terminal 2
```

Dans MetaMask, ajouter le réseau (RPC `http://127.0.0.1:8545`, chain ID `31337`) puis importer les comptes affichés par `npx hardhat node` : le premier est l'administrateur, le deuxième Alice, le troisième Bob. Ces clés sont publiques : ne jamais y envoyer de vrais fonds.

Pour revenir sur Sepolia, **supprimer `frontend/.env.local`** puis relancer `npm run dev`.

## Pages

| Page | Contenu |
|---|---|
| Accueil | présentation et connexion |
| Connexion | adresse, vérification du réseau, rôle |
| Dashboard | collection, limite 4 cartes, cooldown, offres reçues |
| Catalogue | 17 modèles et cartes créées, filtre par rareté |
| Détail d'une carte | illustration, propriétaire, verrou, historique, métadonnées IPFS |
| Échanges | proposer, accepter, refuser, annuler |
| Historique | événements, transactions, anciens propriétaires |
| Admin | création et attribution (visible par l'administrateur seulement) |

## Tests

```bash
npx hardhat test              # smart contract (à la racine)
npx hardhat test --coverage
cd frontend && npm test       # règles et erreurs de l'interface
```

Le contrat possède 27 tests, avec 100 % des lignes et instructions couvertes. La procédure de test de l'application est dans [docs/PLAN_DE_TEST.md](docs/PLAN_DE_TEST.md).

## Déploiement

- Réseau : Sepolia (chain ID 11155111)
- Contrat : `0xD02CC990fB288b2a81b6BD13b25EbD3139094Ba2`
- Symbole : GCH

`npm run build` (dans `frontend/`) produit un site statique dans `frontend/dist/`.

## IPFS

Images et métadonnées de 17 modèles hébergées via Pinata. Le JSON IPFS est un instantané initial : propriétaire, historique et dates de référence sont ceux du contrat.

## Sécurité

Ne jamais publier de clé privée, de JWT Pinata ni de fichier `.env`. Les variables `VITE_*` sont visibles dans le navigateur et ne doivent contenir aucun secret. Les contrôles de l'interface sont informatifs : seul le contrat fait foi.

## Limites connues

- L'interface lit les cartes et les offres une par une : adapté à un projet de cours, pas à des milliers de NFT.
- L'historique dépend des limites de lecture d'événements du fournisseur RPC.
- Pas de paiement, de vente, ni d'enchères (hors périmètre).
