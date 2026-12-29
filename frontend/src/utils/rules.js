// Règles métier reproduites côté interface pour informer l'utilisateur AVANT signature.
// Le contrat reste le seul juge : ces fonctions ne remplacent aucune vérification on-chain.
import { sameAddress } from "./format.js";
import { MESSAGES } from "./errors.js";

export const MAX_CARDS = 4;
export const TRADE_STATUS = ["En attente", "Acceptée", "Refusée", "Annulée", "Expirée"];

// Le verrou est levé quand le timestamp courant atteint la date de déblocage.
export const isActive = (until, now) => now < until;

export function tradeBlockers({ offered, requested, proposer, recipient, cooldowns = {}, now }) {
  if (!offered || !requested) return [];
  const out = [];
  if (sameAddress(proposer, recipient) || offered.tokenId === requested.tokenId) out.push(MESSAGES.InvalidTrade);
  if (!sameAddress(offered.owner, proposer) || !sameAddress(requested.owner, recipient)) out.push(MESSAGES.NotCardOwner);
  if (offered.value !== requested.value) out.push(MESSAGES.ValueMismatch);
  if (isActive(cooldowns.proposer ?? 0, now) || isActive(cooldowns.recipient ?? 0, now)) out.push(MESSAGES.CooldownActive);
  if (isActive(offered.lockedUntil, now) || isActive(requested.lockedUntil, now)) out.push(MESSAGES.CardLocked);
  return out;
}

// Statut affiché : ajoute l'expiration et l'offre « obsolète » (une carte a changé de mains).
export function tradeState(trade, versions, now) {
  if (trade.status !== 0) return { key: trade.status, label: TRADE_STATUS[trade.status], open: false };
  if (now >= trade.expiresAt) return { key: 4, label: TRADE_STATUS[4], open: false };
  const stale =
    versions[trade.offeredTokenId] !== trade.offeredVersion ||
    versions[trade.requestedTokenId] !== trade.requestedVersion;
  return { key: 0, label: stale ? "Obsolète" : TRADE_STATUS[0], open: true, stale };
}
