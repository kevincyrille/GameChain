# Plan de test de l'application

## 1. Procédure

1. Tests automatiques : `npx hardhat test` à la racine, puis `npm test` et `npm run build` dans `frontend/`.
2. Recette en local (section 2) : permet de tout tester sans ETH et avec des cartes neuves.
3. Recette sur Sepolia (section 3) : validation finale.

### Préparation locale

1. Lancer le nœud et le script `seed-local.ts` (voir README). Le script crée 6 cartes et dépasse le verrou initial.
2. Importer Admin, Alice et Bob dans MetaMask (réseau 31337).
3. Après un redémarrage du nœud : MetaMask > Paramètres > Avancé > effacer les données d'activité.

Cartes de départ : Alice #1 (commune), #3 (rare), #5 (épique) ; Bob #2 (commune), #4 (rare), #6 (légendaire).

Pour avancer le temps sans attendre, dans `npx hardhat console --network localhost` :

```js
const { ethers } = await network.create();
await ethers.provider.send("evm_increaseTime", [600]);
await ethers.provider.send("evm_mine", []);
```

## 2. Recette fonctionnelle

Jouer les tests dans l'ordre.

| ID | Compte | Action | Résultat attendu | OK ? |
|---|---|---|---|---|
| T01 | — | Ouvrir l'accueil sans connexion | Présentation et bouton de connexion | |
| T02 | Alice | Connecter MetaMask sur un autre réseau | Bandeau « mauvais réseau » et bouton de changement | |
| T03 | Alice | Revenir sur le bon réseau, ouvrir le Dashboard | 3 / 4 cartes, aucun cooldown | |
| T04 | — | Catalogue, filtrer « Rare » | Seules les cartes à 30 points | |
| T05 | Alice | Proposer #1 contre #4 | Message « valeurs différentes », bouton désactivé | |
| T06 | Alice | Proposer #1 contre #2, refuser la signature | « Signature refusée », aucune offre créée | |
| T07 | Alice | Proposer #1 contre #2 et signer | Offre « En attente », expiration dans 24 h | |
| T08 | Bob | Accepter l'offre | #1 passe à Bob, #2 à Alice ; offre « Acceptée » | |
| T09 | Alice, Bob | Dashboard | Cooldown affiché (5 min) pour les deux | |
| T10 | Alice | Détail de #2 | Verrouillée ; Bob dans les anciens propriétaires | |
| T11 | Alice | Proposer #3 contre #4 pendant le cooldown | « Cooldown non terminé » | |
| T12 | Alice | Avancer de 5 min, proposer #2 contre #1 | « Carte verrouillée » | |
| T13 | Alice | Avancer de 5 min encore, proposer #3 contre #4 ; Bob refuse | Statut « Refusée », pas de cooldown | |
| T14 | Alice | Proposer #3 contre #4 puis annuler | Statut « Annulée » | |
| T15 | Alice | Proposer #3 contre #4, avancer de 86400 s | Statut « Expirée », plus de bouton Accepter | |
| T16 | Alice, Bob | Créer deux offres utilisant #3 ; accepter la première, avancer de 10 min | La seconde est « Obsolète », Accepter désactivé | |
| T17 | Admin | Créer une 4e carte pour Alice | Succès, 4 / 4, carte verrouillée | |
| T18 | Admin | Créer une 5e carte pour Alice | « Possède déjà quatre cartes », bouton désactivé | |
| T19 | Alice (4 cartes) | Après 10 min, faire un échange 1 contre 1 | Succès, toujours 4 cartes | |
| T20 | Alice | Ouvrir `#/admin` | « Action réservée à l'administrateur » | |
| T21 | — | Historique | Créations et échanges avec identifiants de transaction | |
| T22 | — | Affichage sur téléphone (ou 390 px de large) | Pas de défilement horizontal de la page | |

Pour T16, l'offre 1 est #3 contre #4 ; l'offre 2 est #3 contre une autre carte rare de Bob (l'administrateur doit d'abord en créer une).

### Test de sécurité : transfert direct

Dans la console Hardhat, après `const { ethers } = await network.create();` :

```js
const [, alice, bob] = await ethers.getSigners();
const c = await ethers.getContractAt("GameChain", "ADRESSE_LOCALE", alice);
await c.transferFrom(alice.address, bob.address, 3); // doit échouer : DirectTransferDisabled
```

(Choisir une carte qu'Alice possède à ce moment-là.)

## 3. Recette sur Sepolia

| ID | Action | Résultat attendu | OK ? |
|---|---|---|---|
| S01 | Supprimer `.env.local`, lancer l'interface, connecter Alice | Réseau Sepolia, collection chargée | |
| S02 | Détail d'une carte | Image et métadonnées IPFS affichées | |
| S03 | Historique | L'échange Alice / Bob déjà réalisé apparaît, liens Etherscan valides | |
| S04 | Proposer un échange de même valeur, accepter avec Bob | Propriétaires mis à jour après confirmation | |
| S05 | Connecter l'administrateur | Onglet Admin visible | |

## 4. Ce qui a déjà été vérifié

Sur un nœud Hardhat local, avec un portefeuille simulé (pas MetaMask) : proposition, acceptation, refus, annulation, expiration, affichage du cooldown et du verrou, historique, création par l'admin, limite de 4 cartes, page admin protégée, largeur mobile. Les tests unitaires de l'interface et le build passent.

Non vérifié : MetaMask réel, réseau Sepolia, chargement réel des images IPFS.
