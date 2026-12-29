import test from "node:test";
import assert from "node:assert/strict";
import { tradeBlockers, tradeState, isActive } from "../src/utils/rules.js";
import { MESSAGES, readableError } from "../src/utils/errors.js";
import { formatDuration, cidFromUri } from "../src/utils/format.js";

const alice = "0xAAaA000000000000000000000000000000000001";
const bob = "0xBBbB000000000000000000000000000000000002";
const card = (tokenId, owner, extra = {}) => ({ tokenId, owner, value: 30, lockedUntil: 0, ...extra });
const base = () => ({
  offered: card(1, alice),
  requested: card(2, bob),
  proposer: alice,
  recipient: bob,
  now: 1000,
});

test("échange valide : aucun blocage", () => {
  assert.deepEqual(tradeBlockers(base()), []);
});

test("valeurs différentes", () => {
  const t = base();
  t.requested.value = 50;
  assert.deepEqual(tradeBlockers(t), [MESSAGES.ValueMismatch]);
});

test("carte verrouillée et cooldown", () => {
  const t = base();
  t.offered.lockedUntil = 1001;
  t.cooldowns = { recipient: 1200 };
  assert.deepEqual(tradeBlockers(t), [MESSAGES.CooldownActive, MESSAGES.CardLocked]);
});

test("le verrou est levé exactement à la date de déblocage", () => {
  assert.equal(isActive(1000, 999), true);
  assert.equal(isActive(1000, 1000), false);
});

test("carte qui n'appartient plus au bon portefeuille", () => {
  const t = base();
  t.requested.owner = alice;
  assert.ok(tradeBlockers(t).includes(MESSAGES.NotCardOwner));
});

test("statut : en attente, obsolète, expirée, acceptée", () => {
  const trade = { status: 0, expiresAt: 5000, offeredTokenId: 1, requestedTokenId: 2, offeredVersion: 0, requestedVersion: 0 };
  assert.equal(tradeState(trade, { 1: 0, 2: 0 }, 100).label, "En attente");
  assert.equal(tradeState(trade, { 1: 1, 2: 0 }, 100).label, "Obsolète");
  assert.equal(tradeState(trade, { 1: 0, 2: 0 }, 5000).label, "Expirée");
  assert.equal(tradeState({ ...trade, status: 1 }, {}, 100).open, false);
});

test("traduction des erreurs", () => {
  assert.equal(readableError({ revert: { name: "CardLocked" } }), MESSAGES.CardLocked);
  assert.equal(readableError({ code: "ACTION_REJECTED" }), "Signature refusée dans MetaMask.");
  const iface = { parseError: () => ({ name: "TradeExpired" }) };
  assert.equal(readableError({ info: { error: { data: "0x12345678" } } }, iface), MESSAGES.TradeExpired);
});

test("formatage", () => {
  assert.equal(formatDuration(305), "5 min 05 s");
  assert.equal(formatDuration(86400), "24 h 00 min");
  assert.equal(cidFromUri("ipfs://bafyabc"), "bafyabc");
});
