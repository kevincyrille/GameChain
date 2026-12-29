export const RARITIES = [
  { id: 0, key: "common", label: "Commune", value: 10 },
  { id: 1, key: "rare", label: "Rare", value: 30 },
  { id: 2, key: "epic", label: "Épique", value: 50 },
  { id: 3, key: "legendary", label: "Légendaire", value: 100 },
];

export const shortAddress = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");

export const sameAddress = (a, b) => Boolean(a && b) && a.toLowerCase() === b.toLowerCase();

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min ${rest} s`;
}

export const formatDate = (ts) => (ts ? new Date(ts * 1000).toLocaleString("fr-FR") : "—");

export function cidFromUri(uri = "") {
  return uri.replace(/^ipfs:\/\//, "").replace(/^ipfs\//, "");
}
