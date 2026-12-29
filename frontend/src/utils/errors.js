// Traduction des erreurs personnalisées du contrat GameChain.
export const MESSAGES = {
  CapacityReached: "Ce portefeuille possède déjà quatre cartes.",
  CardLocked: "Cette carte est actuellement verrouillée.",
  CooldownActive: "Le cooldown d'un des participants n'est pas terminé.",
  ValueMismatch: "Les valeurs des cartes sont différentes.",
  TradeExpired: "Cette proposition a expiré.",
  NotCardOwner: "Vous n'êtes pas propriétaire de cette carte (ou le destinataire ne l'est plus).",
  InvalidTrade: "Échange invalide : choisissez deux cartes de deux portefeuilles différents.",
  TradeNotFound: "Cette proposition n'existe pas.",
  TradeNotPending: "Cette proposition a déjà été acceptée, refusée ou annulée.",
  UnauthorizedTradeAction: "Vous n'êtes pas autorisé à effectuer cette action sur cette proposition.",
  StaleTrade: "Proposition obsolète : une des cartes a changé de propriétaire depuis.",
  InvalidMetadata: "Métadonnées invalides : nom, URI et CID sont obligatoires.",
  DirectTransferDisabled: "Les transferts directs sont interdits : passez par un échange.",
  OwnableUnauthorizedAccount: "Action réservée à l'administrateur.",
  ERC721NonexistentToken: "Cette carte n'existe pas.",
};

function findRevertData(err, depth = 0) {
  if (!err || typeof err !== "object" || depth > 4) return null;
  if (typeof err.data === "string" && err.data.startsWith("0x") && err.data.length >= 10) return err.data;
  for (const key of ["data", "error", "info", "cause"]) {
    const found = findRevertData(err[key], depth + 1);
    if (found) return found;
  }
  return null;
}

export function readableError(err, iface) {
  if (err?.code === "ACTION_REJECTED" || err?.code === 4001 || err?.info?.error?.code === 4001) {
    return "Signature refusée dans MetaMask.";
  }
  let name = err?.revert?.name;
  const data = findRevertData(err);
  if (!name && data && iface) {
    try {
      name = iface.parseError(data)?.name;
    } catch {
      // donnée illisible : on retombe sur le message générique
    }
  }
  if (name && MESSAGES[name]) return MESSAGES[name];
  if (err?.code === "INSUFFICIENT_FUNDS") return "Solde ETH de test insuffisant pour payer le gaz.";
  return err?.shortMessage || err?.message || "Une erreur inconnue est survenue.";
}
