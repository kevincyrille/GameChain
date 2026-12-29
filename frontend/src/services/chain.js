// Toutes les lectures du contrat sont regroupées ici.
import { Contract, JsonRpcProvider, Network } from "ethers";
import { ABI, CHAIN_ID, CONTRACT_ADDRESS, DEPLOY_BLOCK, RPC_URL } from "../config/contract.js";

const network = Network.from(CHAIN_ID);
export const readProvider = new JsonRpcProvider(RPC_URL, network, { staticNetwork: network, cacheTimeout: -1 });
export const reader = new Contract(CONTRACT_ADDRESS, ABI, readProvider);

const range = (n) => Array.from({ length: n }, (_, i) => i);

// Limite le nombre d'appels simultanés (les RPC publics sont bridés).
async function inBatches(items, fn, size = 8) {
  const out = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  }
  return out;
}

export async function loadCard(tokenId) {
  const id = BigInt(tokenId);
  const [c, owner, version] = await Promise.all([
    reader.getCardDetails(id),
    reader.ownerOf(id),
    reader.transferVersion(id),
  ]);
  return {
    tokenId: Number(id),
    name: c.name,
    rarity: Number(c.rarity),
    value: Number(c.value),
    imageCID: c.imageCID,
    metadataURI: c.metadataURI,
    createdAt: Number(c.createdAt),
    lastTransferAt: Number(c.lastTransferAt),
    lockedUntil: Number(c.lockedUntil),
    owner,
    version: Number(version),
  };
}

export async function loadAllCards() {
  const supply = Number(await reader.totalSupply());
  const ids = await inBatches(range(supply), (i) => reader.tokenByIndex(i));
  const cards = await inBatches(ids, loadCard, 4);
  return cards.sort((a, b) => a.tokenId - b.tokenId);
}

export async function loadTrades() {
  const next = Number(await reader.nextTradeId());
  return inBatches(range(next - 1), async (i) => {
    const t = await reader.getTrade(i + 1);
    return {
      id: i + 1,
      proposer: t.proposer,
      recipient: t.recipient,
      offeredTokenId: Number(t.offeredTokenId),
      requestedTokenId: Number(t.requestedTokenId),
      offeredVersion: Number(t.offeredVersion),
      requestedVersion: Number(t.requestedVersion),
      createdAt: Number(t.createdAt),
      expiresAt: Number(t.expiresAt),
      status: Number(t.status),
    };
  });
}

export const loadCooldown = async (address) => Number(await reader.cooldownUntil(address));

// Lecture des événements par tranches ; la tranche est réduite si le RPC la refuse.
export async function loadEvents() {
  const latest = await readProvider.getBlockNumber();
  let from = DEPLOY_BLOCK;
  let step = 40000;
  const logs = [];
  while (from <= latest) {
    const to = Math.min(from + step - 1, latest);
    try {
      logs.push(...(await reader.queryFilter("*", from, to)));
      from = to + 1;
    } catch (err) {
      if (step <= 500) throw err;
      step = Math.floor(step / 2);
    }
  }
  const wanted = ["CardMinted", "TradeProposed", "TradeAccepted", "TradeRejected", "TradeCancelled"];
  const events = logs.filter((l) => wanted.includes(l.fragment?.name));
  const blocks = [...new Set(events.map((e) => e.blockNumber))];
  const times = new Map(
    await inBatches(blocks, async (n) => [n, (await readProvider.getBlock(n)).timestamp]),
  );
  return events
    .map((e) => ({
      name: e.fragment.name,
      args: e.args,
      txHash: e.transactionHash,
      block: e.blockNumber,
      index: e.index,
      time: times.get(e.blockNumber),
    }))
    .sort((a, b) => b.block - a.block || b.index - a.index);
}
