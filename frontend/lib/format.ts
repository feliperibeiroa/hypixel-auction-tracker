// Remove códigos de cor do Minecraft (§a, §6 ...)
export function limparNome(nome: string): string {
  return nome.replace(/§./g, "");
}

// "[Lvl 100] Ocelot" -> { nivel: 100, nome: "Ocelot" }
export function parsePet(nome: string): { nivel: number | null; nome: string } {
  const limpo = limparNome(nome);
  const m = limpo.match(/\[Lvl\s*(\d+)\]\s*(.+)/i);
  return m ? { nivel: Number(m[1]), nome: m[2] } : { nivel: null, nome: limpo };
}

export function tempoRestante(fimMs: number, agoraMs: number): string {
  const s = Math.floor((fimMs - agoraMs) / 1000);
  if (s <= 0) return "encerrado";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s % 60}s`;
  return `${s}s`;
}

export function haQuanto(epochSeg: number, agoraMs: number): string {
  const s = Math.max(0, Math.floor(agoraMs / 1000 - epochSeg));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}min`;
}

export const TIER_STYLE: Record<string, string> = {
  COMMON: "bg-gray-500/15 text-gray-300 ring-gray-400/30",
  UNCOMMON: "bg-green-500/15 text-green-300 ring-green-400/30",
  RARE: "bg-blue-500/15 text-blue-300 ring-blue-400/30",
  EPIC: "bg-purple-500/15 text-purple-300 ring-purple-400/30",
  LEGENDARY: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
  MYTHIC: "bg-pink-500/15 text-pink-300 ring-pink-400/30",
};
